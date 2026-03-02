# Alembic — Migraciones de Base de Datos

---

## ¿Qué es esta pieza?

La carpeta `alembic/` contiene todo lo necesario para gestionar la **evolución del esquema** de la base de datos a lo largo del tiempo. Es como un sistema de control de versiones (Git), pero para la estructura de la BD.

---

## El problema que resuelve Alembic

Imagina el ciclo de vida de este proyecto:

```
Semana 1: Creas la tabla users y targets desde cero
Semana 3: Te das cuenta de que targets necesita columna "priority"
Semana 5: Quieres renombrar "target_value" a "address"
Semana 8: Añades una tabla "scan_history" para histórico
```

**Sin Alembic**: Cada cambio es manual. Nadie sabe qué versión del esquema tiene cada instalación. Revertir un cambio es casi imposible.

**Con Alembic**: Cada cambio se registra como un "script de migración". Se aplican en orden. Se pueden revertir.

---

## Estructura de archivos

```
alembic/
├── env.py              ← Configuración del entorno de migraciones
├── script.py.mako      ← Plantilla para generar nuevas migraciones
└── versions/
    ├── abc123_create_users_table.py
    ├── def456_create_targets_table.py
    └── ghi789_add_scan_results.py
```

---

## `alembic/env.py` — Análisis Línea por Línea

### Bloque 1 — Importaciones y setup del path

```python
import asyncio
from logging.config import fileConfig
import os
import sys

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.models import Base
```

**`sys.path.insert(0, ...)`**
- Añade la carpeta raíz del backend (`/app`) al path de búsqueda de módulos Python.
- `__file__` → La ruta del archivo actual (`alembic/env.py`).
- `os.path.abspath(...)` → Convierte a ruta absoluta.
- `os.path.dirname(os.path.dirname(...))` → Sube dos niveles: `alembic/` → `backend/`.
- Sin esto, `from app.models import Base` fallaría porque Python no sabe dónde está `app/`.

**`from app.models import Base`**
- Importa la clase `Base` que es el registro de todos los modelos SQLAlchemy.
- Con `Base.metadata`, Alembic sabe exactamente cómo son las tablas (columnas, tipos, relaciones).

---

### Bloque 2 — Configuración de la URL

```python
database_url = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager"
)
config.set_main_option("sqlalchemy.url", database_url)
```

**`os.getenv("DATABASE_URL", "...")`**
- `os.getenv` lee la variable de entorno `DATABASE_URL`.
- El segundo argumento es el valor por defecto si la variable no existe.
- Alembic necesita la URL de la BD para ejecutar las migraciones directamente.

---

### Bloque 3 — El metadata de los modelos

```python
target_metadata = Base.metadata
```

**`Base.metadata`**
- Objeto especial de SQLAlchemy que contiene la definición completa de todas las tablas.
- Alembic lo usa para comparar el esquema actual de la BD con lo que dicen los modelos.
- Cuando ejecutas `alembic revision --autogenerate`, Alembic:
  1. Lee `target_metadata` (cómo deberían ser las tablas según los modelos Python).
  2. Conecta a PostgreSQL y lee el esquema actual.
  3. Calcula la diferencia (diff).
  4. Genera automáticamente el script de migración con los cambios necesarios.

---

### Bloque 4 — Modo offline vs online

```python
def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()
```

**Modo offline**
- No conecta a la BD real.
- Genera los scripts SQL en texto plano en vez de ejecutarlos.
- Útil para revisar qué SQL se va a ejecutar antes de aplicarlo, o para entornos donde no hay acceso directo a la BD.

---

```python
async def run_async_migrations() -> None:
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()
```

**`pool.NullPool`**
- En vez de mantener un pool de conexiones (innecesario para una migración que dura segundos), usa `NullPool`: cada conexión se crea y se destruye inmediatamente.

**`connection.run_sync(do_run_migrations)`**
- Las migraciones de Alembic son APIs síncronas (no async).
- `run_sync` ejecuta la función síncrona `do_run_migrations` dentro del hilo del event loop de asyncio.
- Es el mismo patrón que `run_in_executor` pero al revés: en vez de ejecutar async en sync, ejecuta sync en async.

---

### Bloque 5 — Punto de entrada

```python
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

Cuando Alembic se ejecuta, detecta el modo y llama a la función correspondiente.

---

## Comandos habituales de Alembic

```bash
# Ver el historial de migraciones
alembic history

# Ver el estado actual (qué migración está aplicada)
alembic current

# Generar automáticamente una migración a partir de los cambios en los modelos
alembic revision --autogenerate -m "add_priority_column"

# Aplicar todas las migraciones pendientes hasta la última
alembic upgrade head

# Revertir la última migración
alembic downgrade -1

# Revertir todas las migraciones
alembic downgrade base
```

---

## `alembic/script.py.mako` — La plantilla

`script.py.mako` es la plantilla que usa Alembic para generar nuevos archivos de migración. Usa el motor de plantillas **Mako**.

Cada vez que ejecutas `alembic revision`, Alembic usa esta plantilla para crear un archivo como:

```python
# alembic/versions/abc123_add_priority.py

revision = 'abc123'
down_revision = 'def456'  # La migración anterior (forma la cadena)

def upgrade() -> None:
    op.add_column('targets', sa.Column('priority', sa.Integer()))

def downgrade() -> None:
    op.drop_column('targets', 'priority')
```

- `revision` → ID único de esta migración (hash hexadecimal aleatorio).
- `down_revision` → ID de la migración anterior. Forma la cadena de versiones.
- `upgrade()` → Qué hacer para avanzar.
- `downgrade()` → Qué hacer para revertir. Siempre es el inverso del upgrade.
