from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings (BaseSettings ):
    """Configuración cargada desde variables de entorno."""

    DATABASE_URL :str ="postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager"

    APP_NAME :str ="Vulnerability Manager API"
    DEBUG :bool =True

    SECRET_KEY :str ="your-secret-key-here-change-in-production-min-32-chars"
    ALGORITHM :str ="HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES :int =60

    class Config :
        env_file =".env"
        case_sensitive =True
        extra ="ignore"

@lru_cache
def get_settings ()->Settings :
    """Retorna instancia cacheada de settings."""
    return Settings ()

settings =get_settings ()
