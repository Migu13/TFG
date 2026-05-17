from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencias import obtener_usuario_actual
from app.base_datos.sesion import obtener_bd
from app.modelos.configuracion_sistema import ConfiguracionSistema
from app.modelos.usuario import Usuario
from app.esquemas.configuracion import RespuestaConfiguracion, ActualizarConfiguracion

enrutador = APIRouter()


async def _obtener_o_crear_configuracion(bd: AsyncSession, usuario: Usuario) -> ConfiguracionSistema:
    resultado = await bd.execute(
        select(ConfiguracionSistema).where(ConfiguracionSistema.propietario_id == usuario.id)
    )
    config = resultado.scalar_one_or_none()
    if config is None:
        config = ConfiguracionSistema(propietario_id=usuario.id, velocidad_nmap="-T4")
        bd.add(config)
        await bd.commit()
        await bd.refresh(config)
    return config


@enrutador.get("/", response_model=RespuestaConfiguracion)
async def obtener_configuracion(
    bd: AsyncSession = Depends(obtener_bd), usuario_actual: Usuario = Depends(obtener_usuario_actual)
):
    config = await _obtener_o_crear_configuracion(bd, usuario_actual)
    return config


@enrutador.put("/", response_model=RespuestaConfiguracion)
async def actualizar_configuracion(
    datos_config: ActualizarConfiguracion,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    config = await _obtener_o_crear_configuracion(bd, usuario_actual)
    config.velocidad_nmap = datos_config.velocidad_nmap
    await bd.commit()
    await bd.refresh(config)
    return config
