# Alembic/Versions — Las Migraciones del Proyecto

---

## ¿Qué son estas migraciones?

Cada archivo en `alembic/versions/` es un **capítulo de la historia** de la base de datos del proyecto. Documentan todos los cambios que ha sufrido el esquema desde el inicio.

---

## La cadena de migraciones

Las migraciones forman una cadena lineal usando `down_revision`:

```
None
  │
  ▼  3e438ce4315b_initial_tables.py   ← La primera (no tiene ancestro)
        │
        ▼  b84bfd4f6c27_crear_tablas_iniciales.py
               │
               ▼  968b9ee9a04f_add_status_and_scan_results_to_targets.py
                      │
                      ▼  0cef3572fd9b_add_scan_columns.py   ← La más reciente (HEAD)
```

Cuando ejecutas `alembic upgrade head`, Alembic aplica las migraciones en este orden exacto.

---

## `3e438ce4315b_initial_tables.py` — La migración inicial

Esta es la primera migración del proyecto. El `down_revision = None` lo confirma: no tiene predecesora.

```python
revision: str = '3e438ce4315b'
down_revision: Union[str, None] = None
```

**¿Qué quería el esquema inicial?**

El `upgrade()` de esta migración revela la visión original del proyecto, más ambiciosa que el estado actual:

```python
def upgrade() -> None:
    op.create_table('users', ...)         # ← Tabla de usuarios
    op.create_table('targets', ...)       # ← Tabla de targets
    op.create_table('scans', ...)         # ← Tabla de escaneos (histórico)
    op.create_table('vulnerabilities', ...)  # ← Tabla de vulnerabilidades
```

**Las tablas `scans` y `vulnerabilities`** revelan el plan arquitectónico completo:
- `scans` → Historial de todos los escaneos (con timestamp de creación).
- `vulnerabilities` → Cada vulnerabilidad detectada en un escaneo, con severidad y CVE ID.

**¿Por qué esas tablas no existen en los modelos Python actuales?**
- El proyecto evolucionó y se simplificó: los resultados del escaneo se guardan directamente en el JSON `scan_results` de `Target` en vez de en tablas separadas.
- Esta migración inicial quedó como **vestigio histórico** pero sus tablas se crearon y quedaron en la BD.

---

### Análisis detallado del SQL generado

**Tabla `users`:**
```python
op.create_table('users',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.Column('hashed_password', sa.String(length=255), nullable=False),
    sa.Column('role', sa.Enum('ADMIN', 'CLIENT', name='userrole'), nullable=False),
    sa.PrimaryKeyConstraint('id')
)
op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)
```

**`sa.Enum('ADMIN', 'CLIENT', name='userrole')`**
- Crea un tipo ENUM en PostgreSQL (no es solo una restricción CHECK, es un tipo nativo de PostgreSQL).
- `name='userrole'` → El nombre del tipo en PostgreSQL. Así puedes reutilizarlo en otras tablas.
- El ENUM garantiza que `role` solo puede tener los valores `'ADMIN'` o `'CLIENT'`.

**`op.create_index(..., unique=True)`**
- Crea un índice único en el campo `email`.
- **Índice** → Estructura de datos que PostgreSQL mantiene para buscar filas por un campo específico mucho más rápido.
- Sin índice: buscar usuarios por email requiere leer TODA la tabla (`O(n)`).
- Con índice: buscar usuarios por email es casi instantáneo (`O(log n)` con B-tree).
- `unique=True` → Garantiza que no puede haber dos usuarios con el mismo email (a nivel de BD).

**Tabla `scans`:**
```python
sa.Column('created_at', sa.DateTime(timezone=True),
          server_default=sa.text('now()'), nullable=False),
```

**`server_default=sa.text('now()')`**
- El valor por defecto se calcula en el **servidor PostgreSQL** (no en Python).
- `now()` → Función SQL que devuelve la fecha/hora actual del servidor.
- Ventaja: la hora es la del servidor de BD, no la del servidor de aplicación (que podrían estar en zonas horarias diferentes).

---

## `968b9ee9a04f_add_status_and_scan_results_to_targets.py`

```python
revision: str = '968b9ee9a04f'
down_revision: Union[str, None] = 'b84bfd4f6c27'

def upgrade() -> None:
    op.add_column('targets', sa.Column('status', sa.String(length=50),
                  nullable=False, server_default='Pendiente'))
    op.add_column('targets', sa.Column('scan_results', sa.JSON(), nullable=True))

def downgrade() -> None:
    op.drop_column('targets', 'scan_results')
    op.drop_column('targets', 'status')
```

Esta migración representa el **pivote arquitectónico** del proyecto:

**`server_default='Pendiente'`**
- El valor por defecto para la columna `status` es el string `'Pendiente'`.
- `server_default` (en vez de `default`) es crucial: cuando se añade la columna a una tabla que ya tiene filas existentes, esas filas necesitan un valor. Con `server_default`, PostgreSQL asigna `'Pendiente'` a todas las filas existentes automáticamente.
- Sin `server_default`, habría que hacer `nullable=True` o proporcionar un valor manualmente.

**`sa.JSON()`**
- Tipo `JSON` de PostgreSQL.
- Permite almacenar documentos JSON arbitrarians.
- Los resultados del escaneo Nmap se guardan directamente aquí.

**`downgrade`**
- El reverso exacto del upgrade: elimina las dos columnas añadidas.
- Si algo sale mal, `alembic downgrade -1` restaura la tabla `targets` a su estado previo.

---

## Resumen: Historia del esquema del proyecto

| Migración | Qué hizo |
|---|---|
| `3e438ce4315b` | Creó users, targets, scans, vulnerabilities (plan original) |
| `b84bfd4f6c27` | Revisión de las tablas iniciales |
| `968b9ee9a04f` | Añadió `status` y `scan_results` a targets (pivote a JSON) |
| `0cef3572fd9b` | Añadió columnas de escaneo adicionales |
