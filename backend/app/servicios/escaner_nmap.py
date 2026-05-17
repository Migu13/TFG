import asyncio
import nmap
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modelos.configuracion_sistema import ConfiguracionSistema
from app.modelos.objetivo import Objetivo


async def escanear_objetivo(objetivo_id: int, direccion_objetivo: str, bd: AsyncSession) -> None:
    try:
        resultado_objetivo = await bd.execute(select(Objetivo).where(Objetivo.id == objetivo_id))
        objetivo = resultado_objetivo.scalar_one_or_none()
        if not objetivo:
            return
        resultado_config = await bd.execute(
            select(ConfiguracionSistema).where(ConfiguracionSistema.propietario_id == objetivo.usuario_id)
        )
        config = resultado_config.scalar_one_or_none()
        velocidad_nmap = config.velocidad_nmap if config else "-T4"
        bucle = asyncio.get_event_loop()
        datos_escaneo = await bucle.run_in_executor(
            None, _ejecutar_escaneo_nmap, direccion_objetivo, velocidad_nmap
        )
        resultado = await bd.execute(select(Objetivo).where(Objetivo.id == objetivo_id))
        objetivo = resultado.scalar_one_or_none()
        if objetivo:
            objetivo.estado = "Finalizado"
            objetivo.resultados_escaneo = datos_escaneo
            await bd.commit()
    except Exception as e:
        try:
            resultado = await bd.execute(select(Objetivo).where(Objetivo.id == objetivo_id))
            objetivo = resultado.scalar_one_or_none()
            if objetivo:
                objetivo.estado = "Error"
                objetivo.resultados_escaneo = {"error": str(e)}
                await bd.commit()
        except Exception:
            pass


def _ejecutar_escaneo_nmap(direccion_objetivo: str, velocidad: str = "-T4") -> dict:
    escaner = nmap.PortScanner()
    escaner.scan(hosts=direccion_objetivo, arguments=f"-sV {velocidad}")
    resultado_escaneo = {}
    for host in escaner.all_hosts():
        datos_host = {
            "nombre_host": escaner[host].hostname(),
            "estado": escaner[host].state(),
            "protocolos": {},
        }
        for protocolo in escaner[host].all_protocols():
            datos_host["protocolos"][protocolo] = {}
            for puerto in escaner[host][protocolo].keys():
                info_puerto = escaner[host][protocolo][puerto]
                datos_host["protocolos"][protocolo][str(puerto)] = {
                    "estado": info_puerto.get("state"),
                    "nombre": info_puerto.get("name"),
                    "producto": info_puerto.get("product"),
                    "version": info_puerto.get("version"),
                    "info_extra": info_puerto.get("extrainfo"),
                }
        resultado_escaneo[host] = datos_host
    return resultado_escaneo
