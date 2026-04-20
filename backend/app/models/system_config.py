from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base


class SystemConfig(Base):
    """Modelo de configuración global del sistema.

    Almacena los parámetros de configuración para los escáneres.
    Solo debe existir un registro con id=1 (singleton).
    """

    __tablename__ = "system_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    whatweb_aggression: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    nmap_timing: Mapped[str] = mapped_column(String(10), nullable=False, default="-T4")

    def __repr__(self) -> str:
        return f"<SystemConfig(id={self.id}, whatweb_aggression={self.whatweb_aggression}, nmap_timing='{self.nmap_timing}')>"
