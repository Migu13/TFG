from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from app.configuracion import configuracion

motor = create_async_engine(configuracion.DATABASE_URL, echo=configuracion.DEPURACION, future=True)
SesionAsincLocal = async_sessionmaker(
    bind=motor,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

async def obtener_bd() -> AsyncSession:
    async with SesionAsincLocal() as sesion:
        try:
            yield sesion
            await sesion.commit()
        except Exception:
            await sesion.rollback()
            raise
        finally:
            await sesion.close()
