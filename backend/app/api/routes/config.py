from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.system_config import SystemConfig
from app.models.user import User
from app.schemas.config import SystemConfigResponse, SystemConfigUpdate

router = APIRouter()


async def _get_or_create_config(db: AsyncSession, user: User) -> SystemConfig:
    result = await db.execute(
        select(SystemConfig).where(SystemConfig.owner_id == user.id)
    )
    config = result.scalar_one_or_none()
    if config is None:
        config = SystemConfig(owner_id=user.id, nmap_timing="-T4")
        db.add(config)
        await db.commit()
        await db.refresh(config)
    return config


@router.get("/", response_model=SystemConfigResponse)
async def get_config(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    config = await _get_or_create_config(db, current_user)
    return config


@router.put("/", response_model=SystemConfigResponse)
async def update_config(
    config_data: SystemConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    config = await _get_or_create_config(db, current_user)
    config.nmap_timing = config_data.nmap_timing
    await db.commit()
    await db.refresh(config)
    return config
