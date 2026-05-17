import enum
from sqlalchemy import Enum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.modelos.base import Base

class RolUsuario(str, enum.Enum):
    ADMIN = "admin"
    CLIENTE = "cliente"

class Usuario(Base):
    __tablename__ = "usuarios"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    correo: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True
    )
    contrasena_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    rol: Mapped[RolUsuario] = mapped_column(
        Enum(RolUsuario), default=RolUsuario.CLIENTE, nullable=False
    )
    objetivos: Mapped[list["Objetivo"]] = relationship(
        "Objetivo", back_populates="usuario", cascade="all, delete-orphan"
    )
    configuracion: Mapped["ConfiguracionSistema"] = relationship(
        "ConfiguracionSistema",
        back_populates="propietario",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Usuario(id={self.id}, correo='{self.correo}', rol='{self.rol}')>"
