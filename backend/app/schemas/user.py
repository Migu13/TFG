from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import UserRole


class UserCreate(BaseModel):
    email: EmailStr = Field(..., description="Email del usuario")
    password: str = Field(
        ..., min_length=8, description="Contraseña (mínimo 8 caracteres)"
    )
    role: UserRole = Field(default=UserRole.CLIENT, description="Rol del usuario")


class UserResponse(BaseModel):
    id: int
    email: str
    role: UserRole
    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    email: str | None = None
