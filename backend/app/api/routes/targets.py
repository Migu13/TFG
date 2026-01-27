"""
API Routes para gestión de Targets.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.models.target import Target
from app.models.user import User
from app.schemas.target import TargetCreate, TargetResponse
from app.api.deps import get_current_user

router = APIRouter()


@router.post("/", response_model=TargetResponse, status_code=status.HTTP_201_CREATED)
async def create_target(
    target_data: TargetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Crea un nuevo target en la base de datos.
    
    Requiere autenticación. El target se asocia automáticamente al usuario autenticado.
    
    - **name**: Nombre descriptivo del target
    - **type**: Tipo (IP o DOMAIN)
    - **target_value**: Dirección IP o dominio
    """
    # Crear nueva instancia de Target usando el ID del usuario autenticado
    new_target = Target(
        name=target_data.name,
        type=target_data.type,
        target_value=target_data.target_value,
        user_id=current_user.id  # Usar el ID del usuario autenticado
    )
    
    # Añadir a la sesión y hacer commit
    db.add(new_target)
    await db.commit()
    await db.refresh(new_target)
    
    return new_target


@router.get("/", response_model=List[TargetResponse])
async def list_targets(
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 100
):
    """
    Lista todos los targets almacenados en la base de datos.
    
    - **skip**: Número de registros a omitir (para paginación)
    - **limit**: Número máximo de registros a devolver
    """
    # Query para obtener todos los targets
    result = await db.execute(
        select(Target)
        .offset(skip)
        .limit(limit)
    )
    targets = result.scalars().all()
    
    return targets


@router.get("/{target_id}", response_model=TargetResponse)
async def get_target(
    target_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Obtiene un target específico por su ID.
    
    - **target_id**: ID del target a buscar
    """
    result = await db.execute(
        select(Target).where(Target.id == target_id)
    )
    target = result.scalar_one_or_none()
    
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target con id {target_id} no encontrado"
        )
    
    return target
