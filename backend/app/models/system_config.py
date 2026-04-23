from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class SystemConfig(Base):
    __tablename__ = "system_config"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), unique=True, nullable=False
    )
    nmap_timing: Mapped[str] = mapped_column(String(10), nullable=False, default="-T4")
    owner: Mapped["User"] = relationship("User", back_populates="config")

    def __repr__(self) -> str:
        return f"<SystemConfig(id={self.id}, owner_id={self.owner_id}, nmap_timing='{self.nmap_timing}')>"
