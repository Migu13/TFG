"""
Schemas de Pydantic para Target.
"""
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.models.target import TargetType


class TargetCreate(BaseModel):
    """Schema para crear un nuevo target."""
    name: str = Field(..., min_length=1, max_length=255, description="Nombre descriptivo del target")
    type: TargetType = Field(..., description="Tipo de target: IP o DOMAIN")
    target_value: str = Field(..., min_length=1, max_length=255, description="Valor del target (dirección IP o dominio)")
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "name": "Production Server",
                "type": "IP",
                "target_value": "192.168.1.100"
            }
        }
    )


class TargetResponse(BaseModel):
    """Schema para la respuesta de un target."""
    id: int
    name: str
    type: TargetType
    target_value: str
    user_id: int
    
    model_config = ConfigDict(from_attributes=True)


class TargetList(BaseModel):
    """Schema para lista de targets."""
    targets: list[TargetResponse]
    total: int
