# Base Model + User Schemas + Users Route + Archivos .env

---

# PARTE 1: `models/base.py` — La clase base de todos los modelos

```python
from sqlalchemy.orm import DeclarativeBase

class Base(DeclarativeBase):
    """Clase base para todos los modelos."""
    pass
```

## ¿Qué es y por qué existe?

Parece el archivo más sencillo de todo el proyecto (solo 5 líneas), pero es fundamental: **todos los modelos SQLAlchemy heredan de `Base`**.

**`from sqlalchemy.orm import DeclarativeBase`**
- `DeclarativeBase` es la nueva forma (SQLAlchemy 2.0+) de definir la clase base.
- En SQLAlchemy 1.x era: `Base = declarative_base()` (una función que devolvía una clase).
- En SQLAlchemy 2.0 es: `class Base(DeclarativeBase): pass` (herencia directa, más pythónico).

**`class Base(DeclarativeBase): pass`**
- `pass` → No añadimos nada propio. Solo heredamos todo de `DeclarativeBase`.
- Lo importante no es el cuerpo de la clase, sino el hecho de que existe y que todos los modelos heredan de ella.

**¿Por qué en un archivo separado?**
- Si `Base` estuviera definida en `models/user.py` y `models/target.py` lo importara → dependencia circular.
- Al estar en `models/base.py`, es el único archivo sin dependencias de otros modelos.
- Alembic también importa `Base` directamente para leer `Base.metadata`.

**`Base.metadata`**
- Cuando una clase hereda de `Base` y define `__tablename__`, SQLAlchemy la registra automáticamente en `Base.metadata`.
- `Base.metadata` contiene la definición completa de todas las tablas.
- Alembic usa `Base.metadata` para saber qué tablas crear en PostgreSQL.

---

# PARTE 2: `schemas/user.py` — Schemas de Usuario y Token

```python
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from app.models.user import UserRole

class UserCreate(BaseModel):
    email: EmailStr = Field(..., description="Email del usuario")
    password: str = Field(..., min_length=8, description="Contraseña (mínimo 8 caracteres)")
    role: UserRole = Field(default=UserRole.CLIENT, description="Rol del usuario")

class UserResponse(BaseModel):
    id: int
    email: str
    role: UserRole
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    email: str | None = None
```

## Análisis Línea por Línea

**`email: EmailStr`**
- `EmailStr` → Tipo especial de Pydantic (requiere `email-validator` instalado).
- Valida que el valor tiene formato de email: `usuario@dominio.com`.
- Si envías `"no_es_un_email"`, Pydantic devuelve `422 Unprocessable Entity` automáticamente.
- Internamente usa `email-validator` que comprueba: formato correcto, dominio válido.

**`password: str = Field(..., min_length=8)`**
- La contraseña debe tener al menos 8 caracteres.
- Si se envía `"abc"` (3 caracteres), Pydantic rechaza con error.
- La contraseña se recibe en texto plano aquí (el schema no sabe de hashing).
- En el endpoint `users.py`, **inmediatamente** se hashea: `hashed_password = get_password_hash(user_data.password)`.

**`class UserResponse` — ¿Qué NO incluye?**
- Tiene `id`, `email`, `role` BUT NO `hashed_password`.
- Esta es la clave: aunque el modelo `User` de SQLAlchemy tiene `hashed_password`, el schema `UserResponse` no lo expone.
- **Nunca devolvemos la contraseña hasheada** (aunque sea hasheada). Es información privada.

**`class Token`**
- El schema de la respuesta al hacer login exitoso.
- `access_token: str` → El JWT generado (la cadena `eyJ...`).
- `token_type: str = "bearer"` → El tipo. `"bearer"` es el tipo estándar OAuth2.
  - `= "bearer"` → Valor por defecto. Siempre valdrá "bearer" salvo que se cambie explícitamente.
- Al hacer login, el backend devuelve: `{"access_token": "eyJhb...", "token_type": "bearer"}`.

**`class TokenData`**
- Solo tiene un campo: `email`.
- Se usa solo internamente en `deps.py` para guardar los datos extraídos del JWT.
- `email: str | None = None` → Puede ser `None` si el token no tiene claim `sub`.

---

# PARTE 3: `api/routes/users.py` — Registro de Usuarios

```python
@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def signup(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db)
):
```

## ¿Qué hace este archivo?

Define dos endpoints para crear usuarios nuevos (registro):
- `POST /api/v1/users/signup` → Registro de un nuevo usuario.
- `POST /api/v1/users/` → Alias del anterior (llama a `signup` internamente).

**¿Por qué no requiere autenticación?**
- No tiene `current_user: User = Depends(get_current_user)`.
- El registro de usuarios tiene que ser accesible sin estar logueado — es el paso previo al login.
- En un sistema más seguro, el registro podría estar protegido (solo admins pueden crear usuarios).

## El flujo del endpoint signup

```python
    result = await db.execute(
        select(User).where(User.email == user_data.email)
    )
    existing_user = result.scalar_one_or_none()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El email {user_data.email} ya está registrado"
        )
```

**¿Por qué HTTP 400 y no 409?**
- `400 Bad Request` → Petición inválida genérica.
- `409 Conflict` → Específicamente para conflictos de recursos (el email ya existe).
- `409` sería más semánticamente correcto aquí, pero `400` también es aceptable y es lo que FastAPI devuelve por defecto para errores de validación.

```python
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        email=user_data.email,
        hashed_password=hashed_password,  # ← Nunca guardamos la contraseña original
        role=user_data.role
    )
```

- `user_data.password` (texto plano) → `get_password_hash(...)` → `hashed_password` (bcrypt).
- Solo `hashed_password` se guarda en la BD. La contraseña original se descarta inmediatamente.

```python
return await signup(user_data, db)
```

**El endpoint `create_user` llama a `signup`**
- En vez de duplicar el código, `create_user` (en la ruta `/`) simplemente llama a la función `signup`.
- `return await signup(...)` → Como `signup` es `async def`, hay que usar `await` para llamarla.
- Este patrón evita duplicación de código (**DRY: Don't Repeat Yourself**).

---

# PARTE 4: Archivos `.env` y `.env.example`

## `backend/.env.example`

```bash
# Database Configuration
DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager

# App Configuration
APP_ENV=development
DEBUG=True
```

**¿Qué es `.env.example`?**
- Una **plantilla** del archivo `.env` real.
- Muestra qué variables son necesarias pero **sin los valores reales** (contraseñas, claves, etc.).
- Se guarda en Git para que otros desarrolladores sepan qué variables configurar.
- El desarrollador copia este archivo: `cp .env.example .env` y rellena los valores reales.

**¿Por qué `.env` no está en Git?**
- El archivo `.env` real contiene secretos (contraseñas, `SECRET_KEY`).
- Está listado en `.gitignore` para que Git nunca lo rastree.
- Subir un `.env` con secretos a GitHub es una de las formas más comunes de filtrar credenciales.

**`DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager`**
Descomposición de la URL de conexión:
- `postgresql+asyncpg://` → Protocolo: PostgreSQL con el driver asyncpg.
- `postgres:postgres` → `usuario:contraseña`.
- `@db` → El hostname. `db` es el nombre del servicio en `docker-compose.yml`, Docker lo resuelve a la IP del contenedor PostgreSQL.
- `:5432` → El puerto de PostgreSQL.
- `/vulnerability_manager` → El nombre de la base de datos.

---

# PARTE 5: `test_auth.py` y `test_targets.py` — Scripts de Prueba

## ¿Qué son estos archivos?

Son **scripts de prueba manual** (no tests automatizados con pytest). Se ejecutaban directamente dentro del contenedor Docker durante el desarrollo para verificar que el sistema funcionaba correctamente.

```bash
# Cómo se ejecutaban
docker exec -it vulnerability-manager-backend-1 python test_auth.py
```

## `test_auth.py` — Verifica el sistema de autenticación

El script completo hace 4 verificaciones en secuencia:

```
1. Crear usuario de prueba (admin@example.com / admin123)
   → Si ya existe, usa el existente

2. Verificar hash de contraseña
   → verify_password("admin123", hash) == True  ✓
   → verify_password("wrongpassword", hash) == False ✓

3. Crear token JWT
   → create_access_token({"sub": "admin@example.com"})
   → Token es un string JWT válido ✓

4. Decodificar token
   → jwt.decode(token, SECRET_KEY)
   → email en payload = "admin@example.com" ✓
```

**`if __name__ == "__main__": asyncio.run(test_auth())`**
- `if __name__ == "__main__"` → Este bloque solo se ejecuta si el script se corre directamente (no si se importa como módulo).
- `asyncio.run(...)` → Ejecuta la corrutina asíncrona `test_auth()` en el bucle de eventos.

## `test_targets.py` — Verifica la creación de usuarios y targets

```
1. Crea un usuario de prueba en la BD
2. Crea un target asociado a ese usuario
3. Lista todos los targets y los imprime
```

**¿Por qué estos archivos existen en el proyecto final?**
Son vestigios del proceso de desarrollo. En producción se usaría pytest para tests automatizados, pero para un TFG desarrollado por una persona, scripts de prueba manual son una forma rápida de verificar que las piezas encajan.
