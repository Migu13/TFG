import enum

from sqlalchemy import Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.modelos.base import Base


class Severidad(str, enum.Enum):
    BAJA = "BAJA"
    MEDIA = "MEDIA"
    ALTA = "ALTA"
    CRITICA = "CRITICA"


class Vulnerabilidad(Base):
    __tablename__ = "vulnerabilidades"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    escaneo_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("escaneos.id"), nullable=False
    )
    titulo: Mapped[str] = mapped_column(String(500), nullable=False)
    severidad: Mapped[Severidad] = mapped_column(Enum(Severidad), nullable=False)
    id_cve: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    descripcion: Mapped[str | None] = mapped_column(Text, nullable=True)
    escaneo: Mapped["Escaneo"] = relationship("Escaneo", back_populates="vulnerabilidades")

    def __repr__(self) -> str:
        return f"<Vulnerabilidad(id={self.id}, titulo='{self.titulo}', severidad='{self.severidad}')>"
