"""
Modelo de Scan (escaneo de seguridad).
"""
import enum
from datetime import datetime
from sqlalchemy import Integer, Enum, ForeignKey, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.models.base import Base


class ScanStatus(str, enum.Enum):
    """Estados posibles de un escaneo."""
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class Scan(Base):
    """Modelo de escaneo de seguridad."""
    
    __tablename__ = "scans"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    target_id: Mapped[int] = mapped_column(Integer, ForeignKey("targets.id"), nullable=False)
    status: Mapped[ScanStatus] = mapped_column(Enum(ScanStatus), default=ScanStatus.PENDING, nullable=False)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relaciones
    target: Mapped["Target"] = relationship("Target", back_populates="scans")
    vulnerabilities: Mapped[list["Vulnerability"]] = relationship("Vulnerability", back_populates="scan", cascade="all, delete-orphan")
    
    def __repr__(self) -> str:
        return f"<Scan(id={self.id}, status='{self.status}', created_at='{self.created_at}')>"
