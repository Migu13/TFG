import asyncio
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modelos.objetivo import Objetivo

logger = logging.getLogger(__name__)
TIEMPO_ESPERA_WAPPALYZER = 120


def _asegurar_protocolo(url: str) -> str:
    url = url.strip()
    if not url.startswith("http://") and (not url.startswith("https://")):
        return f"https://{url}"
    return url


def _ejecutar_wappalyzer_sync(direccion_objetivo: str) -> dict:
    from Wappalyzer import Wappalyzer, WebPage

    url = _asegurar_protocolo(direccion_objetivo)
    logger.info("Ejecutando Wappalyzer (python) para: %s", url)
    wappalyzer = Wappalyzer.latest()
    try:
        pagina_web = WebPage.new_from_url(url, timeout=30)
    except Exception as e:
        logger.warning(f"Error accediendo a {url}: {e}. Intentando con http://...")
        if url.startswith("https://"):
            url = url.replace("https://", "http://", 1)
            pagina_web = WebPage.new_from_url(url, timeout=30)
        else:
            raise e
    resultados = wappalyzer.analyze_with_versions_and_categories(pagina_web)
    tecnologias = []
    for nombre_tec, datos_tec in resultados.items():
        versiones = datos_tec.get("versions", [])
        categorias = datos_tec.get("categories", [])
        tecnologias.append(
            {
                "nombre": nombre_tec,
                "version": versiones[0] if versiones else "",
                "categorias": [{"nombre": cat} for cat in categorias],
                "confianza": 100,
            }
        )
    tecnologias.sort(key=lambda t: (0 if t["version"] else 1, t["nombre"].lower()))
    logger.info("Wappalyzer detectó %d tecnologías para %s", len(tecnologias), url)
    return {"tecnologias": tecnologias, "url": url}


async def escanear_objetivo_web(
    objetivo_id: int, direccion_objetivo: str, bd: AsyncSession
) -> None:
    try:
        bucle = asyncio.get_event_loop()
        datos_pila_tecnologica = await asyncio.wait_for(
            bucle.run_in_executor(None, _ejecutar_wappalyzer_sync, direccion_objetivo),
            timeout=TIEMPO_ESPERA_WAPPALYZER,
        )
        resultado = await bd.execute(select(Objetivo).where(Objetivo.id == objetivo_id))
        objetivo = resultado.scalar_one_or_none()
        if objetivo:
            objetivo.estado = "Finalizado"
            objetivo.pila_tecnologica = datos_pila_tecnologica
            await bd.commit()
    except asyncio.TimeoutError:
        logger.error(
            "Wappalyzer timeout (%ds) para objetivo %s", TIEMPO_ESPERA_WAPPALYZER, objetivo_id
        )
        try:
            resultado = await bd.execute(select(Objetivo).where(Objetivo.id == objetivo_id))
            objetivo = resultado.scalar_one_or_none()
            if objetivo:
                objetivo.estado = "Error"
                objetivo.pila_tecnologica = {
                    "error": f"Escaneo cancelado: Tiempo de espera agotado ({TIEMPO_ESPERA_WAPPALYZER}s)"
                }
                await bd.commit()
        except Exception:
            pass
    except Exception as e:
        logger.error("Error en escanear_objetivo_web para objetivo %s: %s", objetivo_id, e)
        try:
            resultado = await bd.execute(select(Objetivo).where(Objetivo.id == objetivo_id))
            objetivo = resultado.scalar_one_or_none()
            if objetivo:
                objetivo.estado = "Error"
                objetivo.pila_tecnologica = {"error": str(e)}
                await bd.commit()
        except Exception:
            pass
