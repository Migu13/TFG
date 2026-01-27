"""
Exportación de todos los modelos para facilitar imports y para Alembic.
"""
from app.models.base import Base
from app.models.user import User, UserRole
from app.models.target import Target, TargetType
from app.models.scan import Scan, ScanStatus
from app.models.vulnerability import Vulnerability, Severity

__all__ = [
    "Base",
    "User",
    "UserRole",
    "Target",
    "TargetType",
    "Scan",
    "ScanStatus",
    "Vulnerability",
    "Severity",
]
