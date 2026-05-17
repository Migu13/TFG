import asyncio
from logging.config import fileConfig
import os
import sys

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.modelos import Base

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

url_base_datos = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager"
)
config.set_main_option("sqlalchemy.url", url_base_datos)

metadatos_objetivo = Base.metadata


def ejecutar_migraciones_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=metadatos_objetivo,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def ejecutar_migraciones_con_conexion(conexion: Connection) -> None:
    context.configure(connection=conexion, target_metadata=metadatos_objetivo)

    with context.begin_transaction():
        context.run_migrations()


async def ejecutar_migraciones_async() -> None:
    conectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with conectable.connect() as conexion:
        await conexion.run_sync(ejecutar_migraciones_con_conexion)

    await conectable.dispose()


def ejecutar_migraciones_online() -> None:
    asyncio.run(ejecutar_migraciones_async())


if context.is_offline_mode():
    ejecutar_migraciones_offline()
else:
    ejecutar_migraciones_online()
