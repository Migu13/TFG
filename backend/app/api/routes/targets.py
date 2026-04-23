from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.target import Target
from app.models.user import User
from app.schemas.target import TargetCreate, TargetResponse
from app.services.nmap_scanner import scan_target
from app.services.report_generator import generate_pdf_report
from app.services.whatweb_scanner import scan_target_web

router = APIRouter()


async def _get_target_for_user(
    target_id: int, current_user: User, db: AsyncSession
) -> Target:
    result = await db.execute(
        select(Target).where(Target.id == target_id, Target.user_id == current_user.id)
    )
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target con id {target_id} no encontrado",
        )
    return target


@router.post("/", response_model=TargetResponse, status_code=status.HTTP_201_CREATED)
async def create_target(
    target_data: TargetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    new_target = Target(
        name=target_data.name,
        type=target_data.type,
        target_value=target_data.target_value,
        user_id=current_user.id,
        scan_category=target_data.scan_category,
    )
    db.add(new_target)
    await db.commit()
    await db.refresh(new_target)
    return new_target


@router.get("/", response_model=List[TargetResponse])
async def list_targets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    skip: int = 0,
    limit: int = 100,
    scan_category: Optional[str] = Query(
        default=None, description="Filtrar por categoría: nmap o whatweb"
    ),
):
    query = select(Target).where(Target.user_id == current_user.id)
    if scan_category:
        query = query.where(Target.scan_category == scan_category)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    targets = result.scalars().all()
    return targets


@router.get("/{target_id}", response_model=TargetResponse)
async def get_target(
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await _get_target_for_user(target_id, current_user, db)


@router.post("/{target_id}/scan", response_model=TargetResponse)
async def start_scan(
    target_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target = await _get_target_for_user(target_id, current_user, db)
    target.status = "Escaneando"
    await db.commit()
    await db.refresh(target)
    background_tasks.add_task(scan_target, target_id, target.target_value, db)
    return target


@router.post("/{target_id}/scan/web", response_model=TargetResponse)
async def start_web_scan(
    target_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target = await _get_target_for_user(target_id, current_user, db)
    target.status = "Escaneando"
    await db.commit()
    await db.refresh(target)
    background_tasks.add_task(scan_target_web, target_id, target.target_value, db)
    return target


@router.delete("/{target_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_target(
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target = await _get_target_for_user(target_id, current_user, db)
    await db.delete(target)
    await db.commit()


@router.get("/{target_id}/report")
async def download_report(
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target = await _get_target_for_user(target_id, current_user, db)
    if target.status != "Finalizado":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El reporte solo está disponible para targets en estado Finalizado",
        )
    try:
        buffer = generate_pdf_report(target)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error en el servidor al construir el documento: {str(e)}",
        )
    safename = "".join([c if c.isalnum() else "_" for c in target.name])
    headers = {"Content-Disposition": f'attachment; filename="report_{safename}.pdf"'}
    return StreamingResponse(buffer, media_type="application/pdf", headers=headers)


@router.get("/unified-report/pdf")
async def download_unified_report(
    objective: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from sqlalchemy import select

    from app.models.target import Target

    result = await db.execute(
        select(Target).where(
            Target.user_id == current_user.id, Target.target_value == objective
        )
    )
    targets = result.scalars().all()
    if not targets:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontraron objetivos para {objective}",
        )
    unified_target = Target(
        name=targets[0].name,
        target_value=objective,
        type=targets[0].type,
        status="Finalizado",
    )
    has_completed_scans = False
    for t in targets:
        if t.status == "Finalizado":
            has_completed_scans = True
            if t.scan_category == "nmap" and t.scan_results:
                unified_target.scan_results = t.scan_results
            elif t.scan_category in ["whatweb", "wappalyzer"] and t.tech_stack:
                unified_target.tech_stack = t.tech_stack
    if not has_completed_scans:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El reporte solo está disponible si hay al menos un escaneo Finalizado para este objetivo.",
        )
    try:
        buffer = generate_pdf_report(unified_target)
    except Exception as e:
        import traceback

        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error en el servidor al construir el documento: {str(e)}",
        )
    safename = "".join([c if c.isalnum() else "_" for c in objective])
    headers = {"Content-Disposition": f'attachment; filename="report_{safename}.pdf"'}
    return StreamingResponse(buffer, media_type="application/pdf", headers=headers)
