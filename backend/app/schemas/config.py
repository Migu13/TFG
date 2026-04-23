from pydantic import BaseModel, ConfigDict, Field


class SystemConfigResponse(BaseModel):
    id: int
    nmap_timing: str
    model_config = ConfigDict(from_attributes=True)


class SystemConfigUpdate(BaseModel):
    nmap_timing: str = Field(
        ...,
        pattern="^-T[0-5]$",
        description="Parámetro de timing de Nmap (ej: -T3, -T4, -T5)",
    )
    model_config = ConfigDict(json_schema_extra={"example": {"nmap_timing": "-T4"}})
