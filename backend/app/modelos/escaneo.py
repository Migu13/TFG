import enum
from datetime import datetime

from sqlalchemy import JSON, DateTime, Enum, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.modelos.base import Base


class EstadoEscaneo(str, enum.Enum):
    PENDIENTE = "PENDIENTE"
    EJECUTANDO = "EJECUTANDO"
    COMPLETADO = "COMPLETADO"
    FALLIDO = "FALLIDO"


class Escaneo(Base):
    __tablename__ = "escaneos"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    objetivo_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("objetivos.id"), nullable=False
    )
    estado: Mapped[EstadoEscaneo] = mapped_column(
        Enum(EstadoEscaneo), default=EstadoEscaneo.PENDIENTE, nullable=False
    )
    resultado_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    objetivo: Mapped["Objetivo"] = relationship("Objetivo", back_populates="escaneos")
    vulnerabilidades: Mapped[list["Vulnerabilidad"]] = relationship(
        "Vulnerabilidad", back_populates="escaneo", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Escaneo(id={self.id}, estado='{self.estado}', creado_en='{self.creado_en}')>"
