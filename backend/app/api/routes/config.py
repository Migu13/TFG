from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.models.system_config import SystemConfig
from app.models.user import User
from app.schemas.config import SystemConfigResponse, SystemConfigUpdate
from app.api.deps import get_current_user

router = APIRouter()


async def _get_or_create_config(db: AsyncSession) -> SystemConfig:
    """Obtiene la configuración del sistema, creándola si no existe."""
    result = await db.execute(select(SystemConfig).where(SystemConfig.id == 1))
    config = result.scalar_one_or_none()
    if config is None:
        config = SystemConfig(id=1, whatweb_aggression=3, nmap_timing="-T4")
        db.add(config)
        await db.commit()
        await db.refresh(config)
    return config


@router.get("/", response_model=SystemConfigResponse)
async def get_config(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Devuelve la configuración actual del sistema.

    Si no existe una configuración, crea una con valores por defecto:
    - whatweb_aggression: 3 (Agresivo)
    - nmap_timing: -T4 (Rápido)
    """
    config = await _get_or_create_config(db)
    return config


@router.put("/", response_model=SystemConfigResponse)
async def update_config(
    config_data: SystemConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Actualiza la configuración del sistema.

    - **whatweb_aggression**: Nivel de agresividad de WhatWeb (1-4)
    - **nmap_timing**: Parámetro de timing de Nmap (-T0 a -T5)
    """
    config = await _get_or_create_config(db)
    config.whatweb_aggression = config_data.whatweb_aggression
    config.nmap_timing = config_data.nmap_timing
    await db.commit()
    await db.refresh(config)
    return config
