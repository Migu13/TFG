from functools import lru_cache
from pydantic_settings import BaseSettings

class Configuracion(BaseSettings):
    DATABASE_URL: str = (
        "postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager"
    )
    NOMBRE_APP: str = "Vulnerability Manager API"
    DEPURACION: bool = True
    CLAVE_SECRETA: str = "your-secret-key-here-change-in-production-min-32-chars"
    ALGORITMO: str = "HS256"
    MINUTOS_EXPIRACION_TOKEN: int = 60

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"

@lru_cache
def obtener_configuracion() -> Configuracion:
    return Configuracion()
    
configuracion = obtener_configuracion()
