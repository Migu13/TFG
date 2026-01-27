"""
Schemas de Pydantic para User y autenticación.
"""
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from app.models.user import UserRole


class UserCreate(BaseModel):
    """Schema para crear un nuevo usuario."""
    email: EmailStr = Field(..., description="Email del usuario")
    password: str = Field(..., min_length=8, description="Contraseña (mínimo 8 caracteres)")
    role: UserRole = Field(default=UserRole.CLIENT, description="Rol del usuario")


class UserResponse(BaseModel):
    """Schema para la respuesta de un usuario (sin contraseña)."""
    id: int
    email: str
    role: UserRole
    
    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    """Schema para el token de acceso."""
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    """Schema para los datos decodificados del token."""
    email: str | None = None
