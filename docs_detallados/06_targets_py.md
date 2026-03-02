# backend/app/api/routes/targets.py — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

Este archivo define los **endpoints** (rutas) de la API relacionados con los objetivos (targets). Es el "menú" de operaciones que el frontend puede pedir al backend:

- Crear un objetivo nuevo
- Listar todos los objetivos
- Obtener un objetivo por ID
- Iniciar un escaneo
- Eliminar un objetivo

### ¿Qué es un Endpoint?

Un **endpoint** es una URL específica en la API que acepta un tipo concreto de petición HTTP. Es como una "ventanilla" con un número y un propósito:

```
GET    /api/v1/targets/          → Dame todos los targets
POST   /api/v1/targets/          → Crea un nuevo target
GET    /api/v1/targets/5         → Dame el target con ID 5
POST   /api/v1/targets/5/scan    → Inicia el escaneo del target 5
DELETE /api/v1/targets/5         → Borra el target con ID 5
```

### ¿Qué es la Inyección de Dependencias?

La **inyección de dependencias** es un patrón de diseño donde en vez de que una función cree sus propias dependencias (base de datos, autenticación), alguien externo se las "inyecta" (proporciona) cuando la llama.

FastAPI implementa esto con `Depends()`. Al declarar `db: AsyncSession = Depends(get_db)` en un endpoint:
1. FastAPI detecta la dependencia.
2. Llama automáticamente a `get_db()` para obtener la sesión.
3. La pasa al endpoint como argumento.
4. Gestiona limpieza (cierre de sesión) automáticamente al terminar.

Ventajas:
- Código más limpio (el endpoint no sabe cómo se crea la BD).
- Fácil de tesear (se puede inyectar una BD de prueba).
- Reutilizable (misma lógica de autenticación en todos los endpoints).

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```python
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
```

**`from typing import List`**
- `typing` → Módulo de Python para anotaciones de tipo avanzadas.
- `List` → Se usa para indicar "una lista de X cosas": `List[TargetResponse]` = lista de TargetResponse.
- En Python 3.9+ se puede escribir directamente `list[TargetResponse]` sin importar `List`.

**`APIRouter`**
- `APIRouter` es como una mini-aplicación FastAPI. Define endpoints que se registran en la aplicación principal con `app.include_router()`.
- Permite organizar los endpoints en archivos separados sin tener que poner todos en `main.py`.

**`Depends`**
- La función que activa el sistema de inyección de dependencias de FastAPI.
- `Depends(función)` → "Ejecuta `función` y pásame el resultado como argumento".

**`HTTPException`**
- Clase de FastAPI para lanzar errores HTTP con códigos de estado y mensajes descriptivos.
- `raise HTTPException(status_code=404, detail="No encontrado")` → Envía al cliente una respuesta `404 Not Found` con el mensaje.

**`status`**
- Módulo que contiene constantes para los códigos de estado HTTP:
  - `status.HTTP_200_OK` → 200
  - `status.HTTP_201_CREATED` → 201
  - `status.HTTP_404_NOT_FOUND` → 404
- Usar estas constantes es mejor que escribir el número directamente: más legible y evita errores tipográficos.

**`BackgroundTasks`**
- Clase de FastAPI para registrar funciones que se ejecutarán **después** de enviar la respuesta al cliente.
- Perfecto para el escaneo Nmap: enviamos "escaneo iniciado" al frontend y luego ejecutamos Nmap sin bloquear.

**`AsyncSession`**
- La versión asíncrona de la sesión de SQLAlchemy. Necesaria porque el backend es completamente asíncrono.

---

```python
from app.database.session import get_db
from app.models.target import Target
from app.models.user import User
from app.schemas.target import TargetCreate, TargetResponse
from app.api.deps import get_current_user
from app.services.nmap_scanner import scan_target
```

**`from app.database.session import get_db`**
- La función generadora que proporciona sesiones de base de datos (definida en `database/session.py`). FastAPI la llama automáticamente via `Depends(get_db)`.

**`from app.models.target import Target`**
- El modelo ORM de la tabla `targets`. Lo usamos para hacer consultas y modificaciones.

**`from app.schemas.target import TargetCreate, TargetResponse`**
- Los **schemas** son clases Pydantic que definen la estructura del JSON de entrada y salida.

> **💡 Concepto: Pydantic y Schemas**
> **Pydantic** es una librería de validación de datos de Python. FastAPI la usa intensamente.
>
> Un **schema** define qué datos se esperan y en qué formato:
> - `TargetCreate` → Estructura del JSON que el cliente debe enviar al crear un target. Si falta un campo obligatorio o el tipo es incorrecto, FastAPI devuelve automáticamente un `422 Unprocessable Entity` con un mensaje descriptivo.
> - `TargetResponse` → Estructura del JSON que el servidor devuelve. Filtra automáticamente los campos del modelo que no deben exponerse (ej: la contraseña hasheada).

**`from app.api.deps import get_current_user`**
- Función de autenticación. Extrae el token JWT del header `Authorization`, lo valida, y devuelve el usuario autenticado.
- Si el token es inválido o ha expirado → lanza automáticamente `401 Unauthorized`.

**`from app.services.nmap_scanner import scan_target`**
- La función de escaneo que definimos en `nmap_scanner.py`.

---

### Bloque 2 — Creación del router

```python
router = APIRouter()
```

**`router`**
- Instancia de `APIRouter`. Variable estándar que `main.py` busca cuando hace `import targets` y luego `targets.router`.
- Todos los decoradores `@router.get(...)`, `@router.post(...)`, etc. registran endpoints en este router.

---

### Bloque 3 — Endpoint: Crear target

```python
@router.post("/", response_model=TargetResponse, status_code=status.HTTP_201_CREATED)
async def create_target(
    target_data: TargetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
```

**`@router.post("/")`**
- Decorador que registra la función como handler del verbo `POST` en la ruta `"/"`.
- Como el router tiene prefix `/api/v1/targets`, la URL completa es `POST /api/v1/targets/`.

**`response_model=TargetResponse`**
- FastAPI usará el schema `TargetResponse` para:
  1. Filtrar los campos de la respuesta (solo expone los campos definidos en `TargetResponse`).
  2. Serializar el objeto Python a JSON automáticamente.
  3. Documentar en Swagger qué campos devuelve este endpoint.

**`status_code=status.HTTP_201_CREATED`**
- El código HTTP de éxito para este endpoint. `201 Created` indica que se creó un nuevo recurso.

**`target_data: TargetCreate`**
- FastAPI lee el **cuerpo de la petición** (body) como JSON y lo valida contra `TargetCreate`.
- Si el JSON es `{"name": "Mi server", "type": "IP", "target_value": "192.168.1.1"}`, FastAPI crea automáticamente un objeto `TargetCreate` con esos valores.

**`db: AsyncSession = Depends(get_db)`**
- FastAPI llama a `get_db()` y pasa la sesión resultante como `db`.
- `get_db` es un generador que gestiona el ciclo de vida de la sesión (open/commit/rollback/close).

**`current_user: User = Depends(get_current_user)`**
- FastAPI llama a `get_current_user`, que lee el token JWT del header y devuelve el objeto `User` del usuario autenticado.
- Si no hay token válido, `get_current_user` lanza un `HTTPException(401)` y este endpoint nunca llega a ejecutarse.

---

```python
    new_target = Target(
        name=target_data.name,
        type=target_data.type,
        target_value=target_data.target_value,
        user_id=current_user.id
    )
    db.add(new_target)
    await db.commit()
    await db.refresh(new_target)
    return new_target
```

**`new_target = Target(...)`**
- Crea un objeto `Target` en memoria. Aún no está en la base de datos.
- `target_data.name` → Los valores que el cliente envió en el JSON.
- `user_id=current_user.id` → Asociamos el target al usuario autenticado automáticamente. El cliente no necesita (ni puede) especificar el `user_id`.

**`db.add(new_target)`**
- Añade el objeto a la sesión de SQLAlchemy. Está marcado para ser insertado en la siguiente transacción.

**`await db.commit()`**
- Ejecuta el `INSERT INTO targets (...) VALUES (...)` en PostgreSQL.
- El `await` es necesario porque la operación implica I/O a la red (comunicación con PostgreSQL).

**`await db.refresh(new_target)`**
- Después del `commit`, PostgreSQL asigna el `id` (autoincrement). `refresh` sincroniza el objeto Python con la BD para obtener el `id` real.
- Sin esto, `new_target.id` sería `None` y la respuesta al cliente carecería del ID.

**`return new_target`**
- FastAPI convierte el objeto `Target` (SQLAlchemy) a JSON usando el `response_model=TargetResponse`.

---

### Bloque 4 — Endpoint: Listar targets

```python
@router.get("/", response_model=List[TargetResponse])
async def list_targets(
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 100
):
    result = await db.execute(
        select(Target).offset(skip).limit(limit)
    )
    targets = result.scalars().all()
    return targets
```

**`skip: int = 0`**
- Parámetro de **query string** con valor por defecto. FastAPI lo lee automáticamente de la URL.
- Petición: `GET /api/v1/targets/?skip=10&limit=5` → `skip=10`, `limit=5`.
- `= 0` → Si no se proporciona, vale 0.
- Se usa para **paginación**: "sáltate los primeros 10 y dame los siguientes 5".

**`select(Target).offset(skip).limit(limit)`**
- Construye la consulta SQL: `SELECT * FROM targets OFFSET 0 LIMIT 100`.
- `.offset(n)` → Equivale a SQL `OFFSET n` (salta los primeros n registros).
- `.limit(n)` → Equivale a SQL `LIMIT n` (devuelve máximo n registros).

**`result.scalars().all()`**
- `result` es el resultado crudo de la consulta.
- `.scalars()` → Toma el primer elemento de cada fila (el objeto `Target`).
- `.all()` → Convierte el resultset en una lista Python de objetos `Target`.

---

### Bloque 5 — Endpoint: Iniciar escaneo

```python
@router.post("/{target_id}/scan", response_model=TargetResponse)
async def start_scan(
    target_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
```

**`"/{target_id}/scan"`**
- `{target_id}` es un **parámetro de ruta** (path parameter). FastAPI extrae el valor automáticamente de la URL.
- URL: `POST /api/v1/targets/5/scan` → `target_id = 5`.
- FastAPI también valida el tipo: si se pasa `/api/v1/targets/abc/scan`, devuelve `422 Unprocessable Entity` porque `abc` no es un entero.

**`background_tasks: BackgroundTasks`**
- FastAPI inyecta automáticamente esta instancia de `BackgroundTasks`.
- Es el mecanismo para registrar funciones que se ejecutarán después de enviar la respuesta.

---

```python
    target.status = "Escaneando"
    await db.commit()
    await db.refresh(target)

    background_tasks.add_task(scan_target, target_id, target.target_value, db)

    return target
```

**`target.status = "Escaneando"`**
- Actualiza el status inmediatamente en la BD.
- Cuando el frontend haga polling 5 segundos después, verá `"Escaneando"` en la tabla.

**`background_tasks.add_task(scan_target, target_id, target.target_value, db)`**
- Registra `scan_target(target_id, target.target_value, db)` para ejecutarse en segundo plano.
- `add_task(funcion, *args)` → Pasa el resto de argumentos a la función.

**Secuencia de eventos**:
1. `await db.commit()` → Se guarda `status="Escaneando"` en PostgreSQL.
2. `background_tasks.add_task(...)` → Se registra la tarea.
3. `return target` → **Se envía la respuesta al cliente con status="Escaneando"**.
4. FastAPI ejecuta `scan_target(...)` en segundo plano (el cliente ya recibió su respuesta).

---

### Bloque 6 — Endpoint: Eliminar target

```python
@router.delete("/{target_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_target(
    target_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Target).where(Target.id == target_id)
    )
    target = result.scalar_one_or_none()

    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target con id {target_id} no encontrado"
        )

    await db.delete(target)
    await db.commit()
```

**`status.HTTP_204_NO_CONTENT`**
- `204 No Content` → Operación exitosa, sin cuerpo en la respuesta.
- Es el código estándar REST para operaciones DELETE exitosas. No devolvemos el objeto borrado.

**`raise HTTPException(...)`**
- `raise` → En Python, lanzar (throw) una excepción interrumpe el flujo normal del código.
- FastAPI captura automáticamente las `HTTPException` y las convierte en respuestas HTTP.
- `detail=f"..."` → Mensaje descriptivo que el cliente recibirá en el JSON de error.

**`await db.delete(target)`**
- Marca el objeto para eliminación en la próxima transacción.

**`await db.commit()`**
- Ejecuta `DELETE FROM targets WHERE id = ?` en PostgreSQL.
- Gracias al `cascade="all, delete-orphan"` del modelo, también borra automáticamente todos los `Scan` y `Vulnerability` relacionados.

---

## Tabla resumen de endpoints

| Verbo | Ruta | Autenticación | Descripción | Respuesta |
|-------|------|---------------|-------------|-----------|
| POST | `/` | Sí | Crear target | 201 + TargetResponse |
| GET | `/` | No | Listar targets | 200 + List[TargetResponse] |
| GET | `/{id}` | No | Obtener target | 200 + TargetResponse |
| POST | `/{id}/scan` | Sí | Iniciar escaneo | 200 + TargetResponse |
| DELETE | `/{id}` | Sí | Eliminar target | 204 |
