from pydantic import BaseModel, ConfigDict, Field

from app.modelos.objetivo import TipoObjetivo


class CrearObjetivo(BaseModel):
    nombre: str = Field(
        ..., min_length=1, max_length=255, description="Nombre descriptivo del objetivo"
    )
    tipo: TipoObjetivo = Field(..., description="Tipo de objetivo: IP o DOMINIO")
    valor_objetivo: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Valor del objetivo (dirección IP o dominio)",
    )
    categoria_escaneo: str = Field(default="nmap", description="Categoría: nmap o whatweb")
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "nombre": "Servidor Producción",
                "tipo": "IP",
                "valor_objetivo": "192.168.1.100",
                "categoria_escaneo": "nmap",
            }
        }
    )


class RespuestaObjetivo(BaseModel):
    id: int
    nombre: str
    tipo: TipoObjetivo
    valor_objetivo: str
    usuario_id: int
    estado: str
    resultados_escaneo: dict | None = None
    pila_tecnologica: dict | list | None = None
    categoria_escaneo: str = "nmap"
    model_config = ConfigDict(from_attributes=True)


class ListaObjetivos(BaseModel):
    objetivos: list[RespuestaObjetivo]
    total: int
