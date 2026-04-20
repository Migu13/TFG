import nmap
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.target import Target
from app.models.system_config import SystemConfig


async def scan_target(target_id: int, target_address: str, db: AsyncSession) -> None:
    """
    Realiza un escaneo Nmap sobre target_address y actualiza el Target en BD.

    - Consulta la configuración del sistema para obtener nmap_timing.
    - Usa nmap.PortScanner con argumentos '-sV' + timing para detectar versiones de servicios.
    - Al terminar, actualiza status='Finalizado' y guarda los resultados en scan_results.
    - Si ocurre un error, actualiza status='Error'.
    """
    try:
        # Obtener configuración de timing
        config_result = await db.execute(select(SystemConfig).where(SystemConfig.id == 1))
        config = config_result.scalar_one_or_none()
        nmap_timing = config.nmap_timing if config else "-T4"

        loop = asyncio.get_event_loop()
        scan_data = await loop.run_in_executor(None, _run_nmap_scan, target_address, nmap_timing)

        result = await db.execute(select(Target).where(Target.id == target_id))
        target = result.scalar_one_or_none()
        if target:
            target.status = "Finalizado"
            target.scan_results = scan_data
            await db.commit()

    except Exception as e:

        try:
            result = await db.execute(select(Target).where(Target.id == target_id))
            target = result.scalar_one_or_none()
            if target:
                target.status = "Error"
                target.scan_results = {"error": str(e)}
                await db.commit()
        except Exception:
            pass


def _run_nmap_scan(target_address: str, timing: str = "-T4") -> dict:
    """
    Ejecuta el escaneo nmap de forma síncrona (llamada bloqueante).
    Devuelve el resultado como un diccionario serializable.
    """
    scanner = nmap.PortScanner()
    scanner.scan(hosts=target_address, arguments=f"-sV {timing}")

    scan_result = {}
    for host in scanner.all_hosts():
        host_data = {
            "hostname": scanner[host].hostname(),
            "state": scanner[host].state(),
            "protocols": {}
        }
        for proto in scanner[host].all_protocols():
            host_data["protocols"][proto] = {}
            for port in scanner[host][proto].keys():
                port_info = scanner[host][proto][port]
                host_data["protocols"][proto][str(port)] = {
                    "state": port_info.get("state"),
                    "name": port_info.get("name"),
                    "product": port_info.get("product"),
                    "version": port_info.get("version"),
                    "extrainfo": port_info.get("extrainfo"),
                }
        scan_result[host] = host_data

    return scan_result
