from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.nucleo.seguridad import obtener_hash_contrasena
from app.base_datos.sesion import obtener_bd
from app.modelos.usuario import Usuario
from app.esquemas.usuario import CrearUsuario, RespuestaUsuario

enrutador = APIRouter()


@enrutador.post(
    "/registro", response_model=RespuestaUsuario, status_code=status.HTTP_201_CREATED
)
async def registrarse(datos_usuario: CrearUsuario, bd: AsyncSession = Depends(obtener_bd)):
    resultado = await bd.execute(select(Usuario).where(Usuario.correo == datos_usuario.correo))
    usuario_existente = resultado.scalar_one_or_none()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El email {datos_usuario.correo} ya está registrado",
        )
    contrasena_hash = obtener_hash_contrasena(datos_usuario.contrasena)
    nuevo_usuario = Usuario(
        correo=datos_usuario.correo, contrasena_hash=contrasena_hash, rol=datos_usuario.rol
    )
    bd.add(nuevo_usuario)
    await bd.commit()
    await bd.refresh(nuevo_usuario)
    return nuevo_usuario


@enrutador.post("/", response_model=RespuestaUsuario, status_code=status.HTTP_201_CREATED)
async def crear_usuario(datos_usuario: CrearUsuario, bd: AsyncSession = Depends(obtener_bd)):
    return await registrarse(datos_usuario, bd)
