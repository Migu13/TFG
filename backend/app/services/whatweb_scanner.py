import asyncio
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.target import Target

logger = logging.getLogger(__name__)
WAPPALYZER_TIMEOUT = 120


def _ensure_protocol(url: str) -> str:
    url = url.strip()
    if not url.startswith("http://") and (not url.startswith("https://")):
        return f"https://{url}"
    return url


def _run_wappalyzer_sync(target_address: str) -> dict:
    from Wappalyzer import Wappalyzer, WebPage

    url = _ensure_protocol(target_address)
    logger.info("Ejecutando Wappalyzer (python) para: %s", url)
    wappalyzer = Wappalyzer.latest()
    try:
        webpage = WebPage.new_from_url(url, timeout=30)
    except Exception as e:
        logger.warning(f"Error accediendo a {url}: {e}. Intentando con http://...")
        if url.startswith("https://"):
            url = url.replace("https://", "http://", 1)
            webpage = WebPage.new_from_url(url, timeout=30)
        else:
            raise e
    results = wappalyzer.analyze_with_versions_and_categories(webpage)
    technologies = []
    for tech_name, tech_data in results.items():
        versions = tech_data.get("versions", [])
        categories = tech_data.get("categories", [])
        technologies.append(
            {
                "name": tech_name,
                "version": versions[0] if versions else "",
                "categories": [{"name": cat} for cat in categories],
                "confidence": 100,
            }
        )
    technologies.sort(key=lambda t: (0 if t["version"] else 1, t["name"].lower()))
    logger.info("Wappalyzer detectó %d tecnologías para %s", len(technologies), url)
    return {"technologies": technologies, "url": url}


async def scan_target_web(
    target_id: int, target_address: str, db: AsyncSession
) -> None:
    try:
        loop = asyncio.get_event_loop()
        tech_stack_data = await asyncio.wait_for(
            loop.run_in_executor(None, _run_wappalyzer_sync, target_address),
            timeout=WAPPALYZER_TIMEOUT,
        )
        result = await db.execute(select(Target).where(Target.id == target_id))
        target = result.scalar_one_or_none()
        if target:
            target.status = "Finalizado"
            target.tech_stack = tech_stack_data
            await db.commit()
    except asyncio.TimeoutError:
        logger.error(
            "Wappalyzer timeout (%ds) para target %s", WAPPALYZER_TIMEOUT, target_id
        )
        try:
            result = await db.execute(select(Target).where(Target.id == target_id))
            target = result.scalar_one_or_none()
            if target:
                target.status = "Error"
                target.tech_stack = {
                    "error": f"Escaneo cancelado: Tiempo de espera agotado ({WAPPALYZER_TIMEOUT}s)"
                }
                await db.commit()
        except Exception:
            pass
    except Exception as e:
        logger.error("Error en scan_target_web para target %s: %s", target_id, e)
        try:
            result = await db.execute(select(Target).where(Target.id == target_id))
            target = result.scalar_one_or_none()
            if target:
                target.status = "Error"
                target.tech_stack = {"error": str(e)}
                await db.commit()
        except Exception:
            pass
