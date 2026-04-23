import enum
from typing import Optional

from sqlalchemy import JSON, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class TargetType(str, enum.Enum):
    IP = "IP"
    DOMAIN = "DOMAIN"


class Target(Base):
    __tablename__ = "targets"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[TargetType] = mapped_column(Enum(TargetType), nullable=False)
    target_value: Mapped[str] = mapped_column(String(255), nullable=False)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="Pendiente")
    scan_results: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    tech_stack: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    scan_category: Mapped[str] = mapped_column(
        String(50), nullable=False, default="nmap"
    )
    user: Mapped["User"] = relationship("User", back_populates="targets")
    scans: Mapped[list["Scan"]] = relationship(
        "Scan", back_populates="target", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Target(id={self.id}, name='{self.name}', type='{self.type}')>"
