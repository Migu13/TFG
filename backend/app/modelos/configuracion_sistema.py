from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.modelos.base import Base


class ConfiguracionSistema(Base):
    __tablename__ = "configuracion_sistema"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    propietario_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuarios.id"), unique=True, nullable=False
    )
    velocidad_nmap: Mapped[str] = mapped_column(String(10), nullable=False, default="-T4")
    propietario: Mapped["Usuario"] = relationship("Usuario", back_populates="configuracion")

    def __repr__(self) -> str:
        return f"<ConfiguracionSistema(id={self.id}, propietario_id={self.propietario_id}, velocidad_nmap='{self.velocidad_nmap}')>"
