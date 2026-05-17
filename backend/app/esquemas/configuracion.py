from pydantic import BaseModel, ConfigDict, Field


class RespuestaConfiguracion(BaseModel):
    id: int
    velocidad_nmap: str
    model_config = ConfigDict(from_attributes=True)


class ActualizarConfiguracion(BaseModel):
    velocidad_nmap: str = Field(
        ...,
        pattern="^-T[0-5]$",
        description="Parámetro de timing de Nmap (ej: -T3, -T4, -T5)",
    )
    model_config = ConfigDict(json_schema_extra={"example": {"velocidad_nmap": "-T4"}})
