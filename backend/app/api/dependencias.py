from typing import Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.configuracion import configuracion
from app.base_datos.sesion import obtener_bd
from app.modelos.usuario import Usuario
from app.esquemas.usuario import DatosToken

esquema_oauth2 = OAuth2PasswordBearer(tokenUrl="/api/v1/autenticacion/iniciar-sesion/token-acceso")

async def obtener_usuario_actual(
    token: Annotated[str, Depends(esquema_oauth2)], bd: AsyncSession = Depends(obtener_bd)
) -> Usuario:
    excepcion_credenciales = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudieron validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token, configuracion.CLAVE_SECRETA, algorithms=[configuracion.ALGORITMO]
        )
        correo: str = payload.get("sub")
        if correo is None:
            raise excepcion_credenciales
        datos_token = DatosToken(correo=correo)
    except JWTError:
        raise excepcion_credenciales
    resultado = await bd.execute(select(Usuario).where(Usuario.correo == datos_token.correo))
    usuario = resultado.scalar_one_or_none()
    if usuario is None:
        raise excepcion_credenciales
    return usuario
