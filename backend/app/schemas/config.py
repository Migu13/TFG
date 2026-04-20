from pydantic import BaseModel, Field, ConfigDict


class SystemConfigResponse(BaseModel):
    """Schema para la respuesta de configuración del sistema."""
    id: int
    whatweb_aggression: int
    nmap_timing: str

    model_config = ConfigDict(from_attributes=True)


class SystemConfigUpdate(BaseModel):
    """Schema para actualizar la configuración del sistema."""
    whatweb_aggression: int = Field(
        ...,
        ge=1,
        le=4,
        description="Nivel de agresividad de WhatWeb (1=Sigiloso, 2=Moderado, 3=Agresivo, 4=Muy Agresivo)"
    )
    nmap_timing: str = Field(
        ...,
        pattern=r"^-T[0-5]$",
        description="Parámetro de timing de Nmap (ej: -T3, -T4, -T5)"
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "whatweb_aggression": 3,
                "nmap_timing": "-T4"
            }
        }
    )
