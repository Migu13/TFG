from typing import List, Optional
from fastapi import APIRouter ,Depends ,HTTPException ,status ,BackgroundTasks ,Query
from fastapi.responses import StreamingResponse
from sqlalchemy .ext .asyncio import AsyncSession
from sqlalchemy import select

from app .database .session import get_db
from app .models .target import Target
from app .models .user import User
from app .schemas .target import TargetCreate ,TargetResponse
from app .api .deps import get_current_user
from app .services .nmap_scanner import scan_target
from app .services .whatweb_scanner import scan_target_web
from app .services .report_generator import generate_pdf_report

router =APIRouter ()

@router .post ("/",response_model =TargetResponse ,status_code =status .HTTP_201_CREATED )
async def create_target (
target_data :TargetCreate ,
db :AsyncSession =Depends (get_db ),
current_user :User =Depends (get_current_user )
):
    """
    Crea un nuevo target en la base de datos.

    Requiere autenticación. El target se asocia automáticamente al usuario autenticado.

    - **name**: Nombre descriptivo del target
    - **type**: Tipo (IP o DOMAIN)
    - **target_value**: Dirección IP o dominio
    - **scan_category**: Categoría del escaneo (nmap o whatweb)
    """
    new_target =Target (
    name =target_data .name ,
    type =target_data .type ,
    target_value =target_data .target_value ,
    user_id =current_user .id ,
    scan_category =target_data .scan_category
    )
    db .add (new_target )
    await db .commit ()
    await db .refresh (new_target )
    return new_target

@router .get ("/",response_model =List [TargetResponse ])
async def list_targets (
db :AsyncSession =Depends (get_db ),
skip :int =0 ,
limit :int =100 ,
scan_category :Optional [str ]=Query (default =None ,description ="Filtrar por categoría: nmap o whatweb")
):
    """
    Lista todos los targets almacenados en la base de datos.

    - **skip**: Número de registros a omitir (para paginación)
    - **limit**: Número máximo de registros a devolver
    - **scan_category**: Filtrar por categoría de escaneo
    """
    query =select (Target )
    if scan_category :
        query =query .where (Target .scan_category ==scan_category )
    query =query .offset (skip ).limit (limit )
    result =await db .execute (query )
    targets =result .scalars ().all ()
    return targets

@router .get ("/{target_id}",response_model =TargetResponse )
async def get_target (
target_id :int ,
db :AsyncSession =Depends (get_db )
):
    """
    Obtiene un target específico por su ID.

    - **target_id**: ID del target a buscar
    """
    result =await db .execute (
    select (Target ).where (Target .id ==target_id )
    )
    target =result .scalar_one_or_none ()

    if not target :
        raise HTTPException (
        status_code =status .HTTP_404_NOT_FOUND ,
        detail =f"Target con id {target_id} no encontrado"
        )
    return target

@router .post ("/{target_id}/scan",response_model =TargetResponse )
async def start_scan (
target_id :int ,
background_tasks :BackgroundTasks ,
db :AsyncSession =Depends (get_db ),
current_user :User =Depends (get_current_user )
):
    """
    Inicia un escaneo Nmap en segundo plano para el target especificado.

    - El status cambia inmediatamente a 'Escaneando'.
    - Al finalizar el escaneo, el status pasa a 'Finalizado' o 'Error'.
    """
    result =await db .execute (
    select (Target ).where (Target .id ==target_id )
    )
    target =result .scalar_one_or_none ()

    if not target :
        raise HTTPException (
        status_code =status .HTTP_404_NOT_FOUND ,
        detail =f"Target con id {target_id} no encontrado"
        )

    target .status ="Escaneando"
    await db .commit ()
    await db .refresh (target )

    background_tasks .add_task (scan_target ,target_id ,target .target_value ,db )

    return target

@router .post ("/{target_id}/scan/web",response_model =TargetResponse )
async def start_web_scan (
target_id :int ,
background_tasks :BackgroundTasks ,
db :AsyncSession =Depends (get_db ),
current_user :User =Depends (get_current_user )
):
    """
    Inicia un escaneo WhatWeb en segundo plano para el target especificado.

    - Ejecuta WhatWeb para detectar tecnologías web.
    - El status cambia inmediatamente a 'Escaneando'.
    - Al finalizar, guarda el resultado en tech_stack y el status pasa a 'Finalizado' o 'Error'.
    """
    result =await db .execute (
    select (Target ).where (Target .id ==target_id )
    )
    target =result .scalar_one_or_none ()

    if not target :
        raise HTTPException (
        status_code =status .HTTP_404_NOT_FOUND ,
        detail =f"Target con id {target_id} no encontrado"
        )

    target .status ="Escaneando"
    await db .commit ()
    await db .refresh (target )

    background_tasks .add_task (scan_target_web ,target_id ,target .target_value ,db )

    return target

@router .delete ("/{target_id}",status_code =status .HTTP_204_NO_CONTENT )
async def delete_target (
target_id :int ,
db :AsyncSession =Depends (get_db ),
current_user :User =Depends (get_current_user )
):
    """
    Elimina un target por su ID.

    - Requiere autenticación.
    - Devuelve 204 No Content si se elimina correctamente.
    - Devuelve 404 si el target no existe.
    """
    result =await db .execute (
    select (Target ).where (Target .id ==target_id )
    )
    target =result .scalar_one_or_none ()

    if not target :
        raise HTTPException (
        status_code =status .HTTP_404_NOT_FOUND ,
        detail =f"Target con id {target_id} no encontrado"
        )

    await db .delete (target )
    await db .commit ()

@router.get("/{target_id}/report")
async def download_report(
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Descarga un reporte en formato PDF para un target en estado Finalizado.
    """
    result = await db.execute(select(Target).where(Target.id == target_id))
    target = result.scalar_one_or_none()

    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target con id {target_id} no encontrado"
        )
        
    if target.status != "Finalizado":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El reporte solo está disponible para targets en estado Finalizado"
        )

    print(f"Generando reporte PDF para target {target.id} ({target.name})")
    print(f"Scan Results (Nmap): {bool(target.scan_results)} | Tech Stack (WhatWeb): {bool(target.tech_stack)}")
    
    try:
        buffer = generate_pdf_report(target)
    except Exception as e:
        print(f"ERROR GENERANDO PDF: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error en el servidor al construir el documento: {str(e)}"
        )
    
    # Safe filename
    safename = "".join([c if c.isalnum() else "_" for c in target.name])
    headers = {
        'Content-Disposition': f'attachment; filename="report_{safename}.pdf"'
    }

    return StreamingResponse(buffer, media_type="application/pdf", headers=headers)
