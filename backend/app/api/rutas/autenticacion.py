from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.configuracion import configuracion
from app.nucleo.seguridad import crear_token_acceso, verificar_contrasena
from app.base_datos.sesion import obtener_bd
from app.modelos.usuario import Usuario
from app.esquemas.usuario import Token

enrutador = APIRouter()


@enrutador.post("/iniciar-sesion/token-acceso", response_model=Token)
async def iniciar_sesion_token(
    datos_formulario: Annotated[OAuth2PasswordRequestForm, Depends()],
    bd: AsyncSession = Depends(obtener_bd),
):
    resultado = await bd.execute(select(Usuario).where(Usuario.correo == datos_formulario.username))
    usuario = resultado.scalar_one_or_none()
    if not usuario or not verificar_contrasena(datos_formulario.password, usuario.contrasena_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    expiracion_token = timedelta(minutes=configuracion.MINUTOS_EXPIRACION_TOKEN)
    token_acceso = crear_token_acceso(
        datos={"sub": usuario.correo}, delta_expiracion=expiracion_token
    )
    return Token(token_acceso=token_acceso, tipo_token="bearer")
