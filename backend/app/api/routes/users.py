"""
API Routes para gestión de Usuarios.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse
from app.core.security import get_password_hash

router = APIRouter()


@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def signup(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Registra un nuevo usuario en el sistema.
    
    - **email**: Email del usuario (debe ser único)
    - **password**: Contraseña (mínimo 8 caracteres)
    - **role**: Rol del usuario (admin o client, por defecto client)
    
    Returns:
        Usuario creado (sin contraseña)
        
    Raises:
        400: Si el email ya está registrado
    """
    # Verificar si el email ya existe
    result = await db.execute(
        select(User).where(User.email == user_data.email)
    )
    existing_user = result.scalar_one_or_none()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El email {user_data.email} ya está registrado"
        )
    
    # Crear nuevo usuario con contraseña hasheada
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        email=user_data.email,
        hashed_password=hashed_password,
        role=user_data.role
    )
    
    # Guardar en la base de datos
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    return new_user


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Endpoint alternativo para crear usuario (alias de /signup).
    
    - **email**: Email del usuario (debe ser único)
    - **password**: Contraseña (mínimo 8 caracteres)
    - **role**: Rol del usuario (admin o client, por defecto client)
    """
    # Reutilizar la lógica de signup
    return await signup(user_data, db)
