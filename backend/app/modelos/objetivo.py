import enum
from typing import Optional
from sqlalchemy import JSON, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.modelos.base import Base

class TipoObjetivo(str, enum.Enum):
    IP = "IP"
    DOMINIO = "DOMINIO"

class Objetivo(Base):
    __tablename__ = "objetivos"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(255), nullable=False)
    tipo: Mapped[TipoObjetivo] = mapped_column(Enum(TipoObjetivo), nullable=False)
    valor_objetivo: Mapped[str] = mapped_column(String(255), nullable=False)
    usuario_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuarios.id"), nullable=False
    )
    estado: Mapped[str] = mapped_column(String(50), nullable=False, default="Pendiente")
    resultados_escaneo: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    pila_tecnologica: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    categoria_escaneo: Mapped[str] = mapped_column(
        String(50), nullable=False, default="nmap"
    )
    usuario: Mapped["Usuario"] = relationship("Usuario", back_populates="objetivos")
    escaneos: Mapped[list["Escaneo"]] = relationship(
        "Escaneo", back_populates="objetivo", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Objetivo(id={self.id}, nombre='{self.nombre}', tipo='{self.tipo}')>"
