from pydantic import BaseModel, ConfigDict, Field

from app.models.target import TargetType


class TargetCreate(BaseModel):
    name: str = Field(
        ..., min_length=1, max_length=255, description="Nombre descriptivo del target"
    )
    type: TargetType = Field(..., description="Tipo de target: IP o DOMAIN")
    target_value: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Valor del target (dirección IP o dominio)",
    )
    scan_category: str = Field(default="nmap", description="Categoría: nmap o whatweb")
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "name": "Production Server",
                "type": "IP",
                "target_value": "192.168.1.100",
                "scan_category": "nmap",
            }
        }
    )


class TargetResponse(BaseModel):
    id: int
    name: str
    type: TargetType
    target_value: str
    user_id: int
    status: str
    scan_results: dict | None = None
    tech_stack: dict | list | None = None
    scan_category: str = "nmap"
    model_config = ConfigDict(from_attributes=True)


class TargetList(BaseModel):
    targets: list[TargetResponse]
    total: int
