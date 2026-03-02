# Pydantic Schemas: schemas/target.py — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

Los **schemas** son la "aduana" de la API. Definen exactamente qué datos son aceptables de entrada y cuáles son los datos que se devuelven como salida.

---

## ¿Qué es Pydantic?

**Pydantic** es una librería Python de validación de datos. Usa las anotaciones de tipo de Python para:
1. **Validar** automáticamente que los datos tienen el formato correcto.
2. **Convertir** los tipos si es posible (ej: el string `"42"` a entero `42`).
3. **Rechazar** con mensajes claros si los datos son incorrectos.

FastAPI se basa enormemente en Pydantic: cada cuerpo de petición y respuesta pasa por él.

### La diferencia entre un Modelo y un Schema:

| | Modelo (SQLAlchemy) | Schema (Pydantic) |
|---|---|---|
| **Dónde vive** | Mapeado a tabla BD | Solo en Python/API |
| **Para qué** | Leer/escribir en BD | Validar entrada/salida HTTP |
| **Tiene lógica de BD** | Sí (relationships, etc.) | No |
| **Ejemplo** | `class Target(Base)` | `class TargetCreate(BaseModel)` |

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```python
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.models.target import TargetType
```

**`from datetime import datetime`**
- La clase `datetime` de Python para representar fecha y hora.
- Se importa aunque `TargetCreate` y `TargetResponse` no la usen directamente; puede usarse en schemas de auditoría (timestamps de creación/modificación).

**`from pydantic import BaseModel, Field, ConfigDict`**
- `BaseModel` → La clase base de todos los schemas Pydantic.
- `Field` → Función para añadir validaciones y metadatos extra a un campo.
- `ConfigDict` → Diccionario de configuración para el schema.

**`from app.models.target import TargetType`**
- Importamos el enum `TargetType` del modelo.
- Al reutilizarlo en el schema, garantizamos que los tipos aceptados son exactamente los mismos (`IP`, `DOMAIN`). No duplicamos la definición.

---

### Bloque 2 — Schema de creación

```python
class TargetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Nombre descriptivo del target")
    type: TargetType = Field(..., description="Tipo de target: IP o DOMAIN")
    target_value: str = Field(..., min_length=1, max_length=255, description="Valor del target (dirección IP o dominio)")
```

**`class TargetCreate(BaseModel):`**
- Schema para la petición `POST /api/v1/targets/`. Define exactamente qué campos acepta el backend.
- Si el cliente envía un campo no definido aquí, Pydantic lo ignora.
- Si falta un campo obligatorio, Pydantic responde automáticamente con `422 Unprocessable Entity`.

**`name: str = Field(...)` — los tres puntos `...`**
- `...` (Ellipsis) en Python es un valor especial que en Pydantic significa "este campo es **obligatorio**".
- Si se pone un valor como `Field("default")`, ese sería el valor por defecto.

**`min_length=1`**
- Validación: el nombre debe tener al menos 1 carácter. Si el cliente envía `""` (string vacío), Pydantic responde con un error.

**`max_length=255`**
- Validación: no más de 255 caracteres. Debe coincidir con el `String(255)` del modelo SQLAlchemy.

**`description="Nombre descriptivo del target"`**
- Solo para documentación. Aparece en Swagger UI (`localhost:8000/docs`) como tooltip del campo.

**`type: TargetType`**
- El tipo es el enum `TargetType`. Pydantic solo aceptará los valores `"IP"` o `"DOMAIN"`.
- Si el cliente envía `"CIDR"` o `"dominio"`, Pydantic lo rechaza automáticamente con un mensaje de error que lista los valores válidos.

---

### Bloque 3 — Ejemplo integrado en el schema

```python
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "name": "Production Server",
                "type": "IP",
                "target_value": "192.168.1.100"
            }
        }
    )
```

**`model_config = ConfigDict(...)`**
- Forma moderna (Pydantic v2) de configurar el modelo.

**`json_schema_extra={"example": {...}}`**
- Define un **ejemplo** que aparece en la documentación Swagger UI.
- Cuando el usuario abre `/docs` y ve el endpoint `POST /targets/`, Swagger muestra este ejemplo en el campo "Request Body" para orientar al desarrollador.

---

### Bloque 4 — Schema de respuesta

```python
class TargetResponse(BaseModel):
    id: int
    name: str
    type: TargetType
    target_value: str
    user_id: int
    status: str
    scan_results: dict | None = None

    model_config = ConfigDict(from_attributes=True)
```

**`class TargetResponse(BaseModel):`**
- Schema para la **respuesta** de la API. Define qué campos se incluyen en el JSON que el backend devuelve.
- Actúa como filtro: el modelo SQLAlchemy `Target` puede tener campos que no quieres exponer (ej: relaciones internas). `TargetResponse` garantiza que solo se expone lo definido aquí.

**`scan_results: dict | None = None`**
- `dict | None` → Puede ser un diccionario o nulo.
- `= None` → Valor por defecto: si no se ha escaneado, el campo vale `None` en vez de ser obligatorio.

**`model_config = ConfigDict(from_attributes=True)`**
- **La línea más importante del schema de respuesta**.
- Por defecto, Pydantic espera recibir un diccionario Python para crear instancias.
- Un objeto SQLAlchemy es una clase con atributos (no un dict).
- `from_attributes=True` le dice a Pydantic: "Si recibes un objeto con atributos (como un ORM model), léelos por nombre de atributo en vez de buscarlos en un dict".
- Sin esta línea, `return new_target` en el endpoint fallaría porque Pydantic no sabría cómo convertir el objeto SQLAlchemy.

---

### Bloque 5 — Schema de lista

```python
class TargetList(BaseModel):
    targets: list[TargetResponse]
    total: int
```

**`TargetList`**
- Schema auxiliar para respuestas paginadas.
- `targets` → La lista de targets en esta página.
- `total` → El número total de targets (para que el frontend pueda mostrar "Página 1 de 5").
- Actualmente no se usa directamente en los endpoints (que devuelven `List[TargetResponse]` directamente), pero está disponible para implementar paginación completa en el futuro.

---

## Flujo de Datos de los Schemas

```
Cliente (Frontend)              FastAPI                    Base de Datos

POST /api/v1/targets/
{
  "name": "Mi server",   ──►  TargetCreate.validate()
  "type": "IP",                   │ ¿min_length=1? ✓
  "target_value": "192.168.1.1"   │ ¿type en enum? ✓
}                                 │ ¿max_length=255? ✓
                                  ▼
                              target_data: TargetCreate
                              new_target = Target(...)  ──►  INSERT INTO targets
                              return new_target         ◄──  id=5 asignado
                                  │
                              TargetResponse.from_orm(new_target)
◄──  {                            │
       "id": 5,                   │
       "name": "Mi server",       │
       "type": "IP",              │
       "status": "Pendiente",     │
       ...                        │
     }                            ▼
```
