from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modelos.usuario import RolUsuario


class CrearUsuario(BaseModel):
    correo: EmailStr = Field(..., description="Correo electrónico del usuario")
    contrasena: str = Field(
        ..., min_length=8, description="Contraseña (mínimo 8 caracteres)"
    )
    rol: RolUsuario = Field(default=RolUsuario.CLIENTE, description="Rol del usuario")


class RespuestaUsuario(BaseModel):
    id: int
    correo: str
    rol: RolUsuario
    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    token_acceso: str
    tipo_token: str = "bearer"


class DatosToken(BaseModel):
    correo: str | None = None
