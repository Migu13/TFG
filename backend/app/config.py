"""
Configuración de la aplicación usando Pydantic Settings.
"""
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Configuración cargada desde variables de entorno."""
    
    # Base de datos
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager"
    
    # Aplicación
    APP_NAME: str = "Vulnerability Manager API"
    DEBUG: bool = True
    
    # Seguridad y JWT
    SECRET_KEY: str = "your-secret-key-here-change-in-production-min-32-chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"  # Ignorar variables de entorno adicionales


@lru_cache
def get_settings() -> Settings:
    """Retorna instancia cacheada de settings."""
    return Settings()


settings = get_settings()
