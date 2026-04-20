import asyncio
import json
import logging
import tempfile
import os
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.target import Target
from app.models.system_config import SystemConfig

logger = logging.getLogger(__name__)

WHATWEB_TIMEOUT = 300  # 5 minutos


async def scan_target_web(target_id: int, target_address: str, db: AsyncSession) -> None:
    """
    Ejecuta WhatWeb sobre el objetivo y actualiza tech_stack en BD.

    - Consulta la configuración del sistema para obtener whatweb_aggression.
    - Al terminar con éxito, status='Finalizado' y guarda resultados en tech_stack.
    - Si ocurre un timeout o error, status='Error' con mensaje descriptivo en tech_stack.
    """
    try:
        # Obtener configuración de agresividad
        config_result = await db.execute(select(SystemConfig).where(SystemConfig.id == 1))
        config = config_result.scalar_one_or_none()
        aggression = config.whatweb_aggression if config else 3

        tech_stack_data = await _run_whatweb(target_address, aggression)

        result = await db.execute(select(Target).where(Target.id == target_id))
        target = result.scalar_one_or_none()
        if target:
            # Comprobar si _run_whatweb devolvió un error interno
            if tech_stack_data and isinstance(tech_stack_data[0], dict) and tech_stack_data[0].get("_timeout"):
                target.status = "Error"
                target.tech_stack = [{"plugins": {"Error": {"string": [
                    f"Escaneo cancelado: Tiempo de espera agotado ({WHATWEB_TIMEOUT // 60} min)"
                ]}}}]
            elif tech_stack_data and isinstance(tech_stack_data[0], dict) and tech_stack_data[0].get("_error"):
                target.status = "Error"
                target.tech_stack = [{"plugins": {"Error": {"string": [
                    tech_stack_data[0]["_error"]
                ]}}}]
            else:
                target.status = "Finalizado"
                target.tech_stack = tech_stack_data
            await db.commit()

    except Exception as e:
        logger.error("Error en scan_target_web para target %s: %s", target_id, e)
        try:
            result = await db.execute(select(Target).where(Target.id == target_id))
            target = result.scalar_one_or_none()
            if target:
                target.status = "Error"
                target.tech_stack = [{"plugins": {"Error": {"string": [str(e)]}}}]
                await db.commit()
        except Exception:
            pass


async def _run_whatweb(target_address: str, aggression: int = 3) -> list[dict]:
    """
    Ejecuta WhatWeb sobre el objetivo y devuelve la salida parseada como lista de dicts.

    - Usa -a {aggression} para el nivel de agresividad configurado.
    - Sigue redirecciones con --follow-redirect=always.
    - Si el objetivo no tiene protocolo, antepone https://.
    - Escribe el JSON a un archivo temporal para captura fiable.
    """
    # No forzar protocolo: WhatWeb sabe resolver dominios por sí mismo

    # Crear archivo temporal para el JSON
    json_fd, json_path = tempfile.mkstemp(suffix=".json", prefix="whatweb_")
    os.close(json_fd)

    try:
        cmd = [
            "whatweb",
            "-a", str(aggression),
            "--follow-redirect=always",
            "--max-redirects=10",
            "--color=never",
            "--no-errors",
            f"--log-json={json_path}",
            target_address,
        ]
        logger.info("Ejecutando WhatWeb: %s", " ".join(cmd))

        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )

        try:
            stdout, stderr = await asyncio.wait_for(
                process.communicate(), timeout=WHATWEB_TIMEOUT
            )
        except asyncio.TimeoutError:
            # Matar el proceso si excede el timeout
            logger.error("WhatWeb timeout (%ds) para %s", WHATWEB_TIMEOUT, target_address)
            try:
                process.kill()
                await process.wait()
            except Exception:
                pass
            # Intentar leer resultados parciales del archivo antes de reportar error
            partial = _read_json_file(json_path)
            if partial:
                logger.info("WhatWeb timeout pero se recuperaron %d resultados parciales", len(partial))
                return partial
            return [{"_timeout": True}]

        if process.returncode != 0:
            logger.warning(
                "WhatWeb terminó con código %s.\nstderr: %s",
                process.returncode,
                stderr.decode(errors="replace")[:500],
            )

        # Leer JSON del archivo temporal
        data = _read_json_file(json_path)
        if data is not None:
            return data

        logger.warning("WhatWeb no generó salida JSON para %s", target_address)
        return []

    except Exception as e:
        logger.error("Error ejecutando WhatWeb: %s", e)
        return [{"_error": str(e)}]
    finally:
        # Limpiar archivo temporal
        try:
            os.unlink(json_path)
        except OSError:
            pass


def _read_json_file(json_path: str) -> list[dict] | None:
    """Lee y parsea el archivo JSON generado por WhatWeb."""
    try:
        with open(json_path, "r", encoding="utf-8", errors="replace") as f:
            raw_output = f.read().strip()
    except FileNotFoundError:
        logger.error("Archivo JSON de WhatWeb no encontrado: %s", json_path)
        return None

    if not raw_output:
        return None

    logger.info("WhatWeb JSON (%d bytes): %s", len(raw_output), raw_output[:300])

    try:
        data = json.loads(raw_output)
        if isinstance(data, list):
            logger.info("WhatWeb devolvió array con %d elementos", len(data))
            return data
        logger.info("WhatWeb devolvió un solo objeto JSON")
        return [data]
    except json.JSONDecodeError:
        # Intentar parsear línea a línea (formato JSON-lines)
        results: list[dict] = []
        for line in raw_output.splitlines():
            line = line.strip()
            if line:
                try:
                    results.append(json.loads(line))
                except json.JSONDecodeError:
                    continue
        if results:
            logger.info("WhatWeb parseado línea a línea: %d objetos", len(results))
            return results
        return None
