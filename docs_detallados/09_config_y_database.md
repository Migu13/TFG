# backend/app/config.py + database/session.py — Documentación Ultra-Detallada

---

# PARTE 1: `config.py` — Configuración y Variables de Entorno

## ¿Qué es esta pieza?

`config.py` es el **archivo de configuración central** del backend. Centraliza todos los valores configurables de la aplicación (URLs, secretos, tiempos de expiración) en un único lugar, leyéndolos desde **variables de entorno**.

### ¿Qué son las Variables de Entorno?

Una variable de entorno es un par **CLAVE=VALOR** definido a nivel del sistema operativo (o del contenedor Docker), que las aplicaciones pueden leer.

¿Por qué no poner la configuración directamente en el código?

```python
DATABASE_URL = "postgresql://admin:mi_super_secreto@produccion.db.com/vulnerable_app"
SECRET_KEY = "clave_secreta_123"
```

Si esto está en el código y lo subes a GitHub, **cualquier persona en el mundo puede ver tu contraseña de base de datos y tu clave secreta**. Esto es una vulnerabilidad gravísima.

Con variables de entorno:
- El código dice `settings.DATABASE_URL` (sin el valor real).
- El valor real se define fuera del código (en Docker, en un archivo `.env`, en el servidor de producción).
- El código puede publicarse abiertamente sin filtrar secretos.

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```python
from pydantic_settings import BaseSettings
from functools import lru_cache
```

**`from pydantic_settings import BaseSettings`**
- `pydantic_settings` → Extensión de Pydantic específica para gestión de configuración.
- `BaseSettings` → Clase base que, al ser extendida, lee automáticamente variables de entorno y las valida con tipos Python.
- Combina dos cosas: leer variables de entorno Y validar que tienen el tipo correcto.

**`from functools import lru_cache`**
- `functools` → Módulo de la librería estándar de Python con utilidades para funciones.
- `lru_cache` → **Least Recently Used Cache**. Decorador que memoriza el resultado de la función y lo devuelve sin recalcular en llamadas posteriores.
- En este contexto: `Settings()` se crea solo una vez, y todas las llamadas a `get_settings()` devuelven la misma instancia.

---

### Bloque 2 — La clase Settings

```python
class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager"
    APP_NAME: str = "Vulnerability Manager API"
    DEBUG: bool = True
```

**`class Settings(BaseSettings):`**
- `Settings` hereda de `BaseSettings`.
- Al instanciar `Settings()`, Pydantic:
  1. Busca variables de entorno con los mismos nombres que los atributos.
  2. Si las encuentra, usa esas. Si no, usa el valor por defecto.
- En Docker, definimos `DATABASE_URL` en `docker-compose.yml` bajo `environment:`. Pydantic la lee automáticamente.

**`DATABASE_URL: str = "..."`**
- `: str` → Tipo esperado: string.
- `= "postgresql+asyncpg://..."` → Valor por defecto si no hay variable de entorno.
- En Docker, la variable de entorno sobreescribe este valor por defecto.

**`DEBUG: bool = True`**
- `: bool` → Tipo booleano.
- Si la variable de entorno `DEBUG=false`, Pydantic la convierte a `False` automáticamente.
- En producción se debería poner `DEBUG=false` para no imprimir las consultas SQL en consola.

---

```python
    SECRET_KEY: str = "your-secret-key-here-change-in-production-min-32-chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
```

**`SECRET_KEY`**
- La clave secreta que se usa para **firmar y verificar los tokens JWT**.
- El valor por defecto es solo para desarrollo. En producción **DEBE** cambiarse por una clave aleatoria de al menos 32 caracteres.
- Si alguien consigue esta clave, puede crear tokens JWT falsos y acceder a la app como cualquier usuario.

**`ALGORITHM: str = "HS256"`**
- El algoritmo criptográfico para firmar el JWT.
- `HS256` → HMAC con SHA-256. Un algoritmo de firma simétrica (usa la misma clave para firmar y verificar).
- Es el algoritmo estándar para JWT en aplicaciones web.

**`ACCESS_TOKEN_EXPIRE_MINUTES: int = 60`**
- Tiempo de vida del token JWT: 60 minutos.
- Después de 60 minutos, el token expira y el usuario necesita hacer login de nuevo.
- Es un balance entre seguridad (tokens cortos = menos riesgo si se roban) y comodidad (tokens más largos = no iniciar sesión tan frecuentemente).

---

### Bloque 3 — Clase Config interna y caché

```python
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"
```

**`class Config:`**
- Clase especial que Pydantic lee para configurar el propio `Settings`.
- Es una "meta-configuración": configuración de la configuración.

**`env_file = ".env"`**
- Le dice a Pydantic que también busque variables en un archivo llamado `.env` en la raíz del proyecto.
- Un `.env` es un archivo de texto con formato `CLAVE=VALOR`:
  ```
  SECRET_KEY=mi_clave_super_secreta_de_produccion
  DATABASE_URL=postgresql+asyncpg://admin:password@prod.server.com/vmanager
  ```
- Útil para desarrollo local sin Docker.

**`case_sensitive = True`**
- Las variables de entorno deben tener exactamente el mismo nombre (mayúsculas/minúsculas). `database_url` ≠ `DATABASE_URL`.

**`extra = "ignore"`**
- Si hay variables de entorno que no corresponden a ningún atributo de `Settings`, las ignora en vez de lanzar un error.

---

```python
@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
```

**`@lru_cache`**
- Decorador que cachea el resultado de `get_settings()`.
- La primera vez que se llama, `Settings()` se instancia (lee variables de entorno).
- Todas las llamadas siguientes devuelven la misma instancia sin releer las variables.
- Garantiza que hay **una única instancia de configuración** en toda la aplicación.

**`settings = get_settings()`**
- Crea la instancia al importar el módulo.
- Todos los archivos que hacen `from app.config import settings` obtienen esta misma instancia.

---

# PARTE 2: `database/session.py` — Sesión de Base de Datos

## ¿Qué es esta pieza?

Gestiona el **ciclo de vida de las conexiones** a PostgreSQL. Define cómo el backend abre, usa, y cierra conexiones de base de datos de forma asíncrona.

## Análisis Línea por Línea

### Bloque 4 — El motor (engine)

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.config import settings

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    future=True,
)
```

**`create_async_engine`**
- Crea el **motor de base de datos**: el objeto de bajo nivel que gestiona el pool de conexiones físicas a PostgreSQL.
- Un pool de conexiones mantiene un set de conexiones abiertas y las reutiliza, en vez de abrir y cerrar una conexión nueva en cada petición (muy costoso).

**`settings.DATABASE_URL`**
- La URL de conexión que definimos en `config.py` y que Docker proporciona como variable de entorno.

**`echo=settings.DEBUG`**
- Si `DEBUG=True`, SQLAlchemy imprime en consola cada consulta SQL que ejecuta. Muy útil para depurar, pero excesivo para producción.

**`future=True`**
- Activa la API de SQLAlchemy 2.0 (más moderna y potente). Habilita características como `select()` en vez de `session.query()`.

---

### Bloque 5 — La fábrica de sesiones

```python
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)
```

**`async_sessionmaker`**
- Crea una **fábrica** de sesiones. Cada vez que se llama `AsyncSessionLocal()`, crea una nueva sesión.
- Una sesión representa una "unidad de trabajo": un conjunto de operaciones en la BD que se confirman o revierten juntas.

**`expire_on_commit=False`**
- Por defecto, después de hacer `commit()`, SQLAlchemy marca todos los atributos de los objetos como "expirados" (necesitan reconsultarse de la BD para ser usados).
- Con `expire_on_commit=False`, los objetos siguen siendo utilizables después del commit sin relanzar consultas adicionales.
- Importante en APIs asíncronas donde queremos devolver el objeto después del commit.

**`autocommit=False`**
- Los cambios NO se guardan automáticamente. Hay que llamar explícitamente a `await db.commit()`.
- Sin esto, el código sería impredecible: un fallo a medias podría guardar datos incompletos.

**`autoflush=False`**
- No envía automáticamente los cambios a la BD antes de las consultas. Control manual total sobre cuándo se escribe.

---

### Bloque 6 — La función generadora `get_db`

```python
async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
```

**`async def get_db() -> AsyncSession:`**
- Función asíncrona generadora (contiene `yield`). FastAPI la usa como dependencia inyectable.

**`async with AsyncSessionLocal() as session:`**
- Crea una nueva sesión. El `async with` garantiza que la sesión se cierra correctamente al salir del bloque.

**`yield session`**
- El punto de "pausa" del generador. FastAPI ejecuta el endpoint con la sesión activa.
- Código del endpoint → se ejecuta aquí → vuelve al generador.

**`await session.commit()`**
- Si el endpoint no lanzó errores, confirma los cambios.

**`await session.rollback()`**
- Si el endpoint lanzó una excepción, deshace todos los cambios de esa sesión.
- Garantiza **atomicidad**: o se guardan todos los cambios o ninguno.

**`raise`**
- Relanza la excepción para que FastAPI la procese y devuelva el error HTTP apropiado.

**`await session.close()`**
- Se ejecuta siempre (con o sin error). Cierra la sesión y devuelve la conexión al pool.
