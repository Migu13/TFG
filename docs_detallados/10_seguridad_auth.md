# Seguridad: security.py + deps.py + auth.py — Documentación Ultra-Detallada

---

# PARTE 1: El Flujo de Autenticación Completo

Antes de entrar línea a línea, es fundamental entender cómo funcionan juntos estos tres archivos.

## ¿Qué es JWT (JSON Web Token)?

Un **JWT** es un token (trozo de texto) que prueba que el portador es quien dice ser. Es como un carnet de identidad digital.

Estructura de un JWT (son tres partes separadas por `.`):

```
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyQGVtYWlsLmNvbSIsImV4cCI6MTcxMDAwMH0.firmadocriptografico
       HEADER                              PAYLOAD                          SIGNATURE
```

- **Header**: Algoritmo usado para la firma.
- **Payload**: Los datos reales (el email del usuario, cuándo expira).
- **Signature**: La firma criptográfica. Garantiza que nadie modificó el token.

El secreto está en la **Signature**: se genera con la `SECRET_KEY`. Sin esa clave, no se puede verificar ni falsificar.

## El flujo completo de autenticación:

```
1. LOGIN  ──►  POST /api/v1/auth/login/access-token
               {username: "user@email.com", password: "mi_pass"}
                    │
                    ▼ auth.py
               Busca usuario en BD
               Verifica contraseña con bcrypt
               Genera token JWT
                    │
               ◄── {access_token: "eyJ...", token_type: "bearer"}

2. USAR API ──►  GET /api/v1/targets/
                 Header: Authorization: Bearer eyJ...
                     │
                     ▼ deps.py (get_current_user)
                 Extrae token del header
                 Decodifica y verifica JWT
                 Busca usuario en BD
                     │
                 ◄── targets.py se ejecuta con current_user disponible
```

---

# `core/security.py` — Análisis Línea por Línea

## ¿Qué es el Hashing de Contraseñas?

Nunca almacenamos contraseñas en texto plano. Si la base de datos es hackeada, las contraseñas reales no quedan expuestas.

**bcrypt** es el algoritmo de hashing de contraseñas más usado:
- Es **unidireccional**: `hash("mi_pass") = "XY7..."`, pero de `"XY7..."` no puedes obtener `"mi_pass"`.
- Es **lento intencionalmente**: tarda ~100ms. Para un usuario haciendo login, imperceptible. Para un hacker que intenta millones de combinaciones, prohibitivo.
- Incluye **salt**: un valor aleatorio añadido antes de hashear. Dos contraseñas iguales producen hashes distintos, defendiendo contra ataques de diccionario.

### Bloque 1 — Importaciones y contexto bcrypt

```python
from datetime import datetime, timedelta
from typing import Any
from jose import jwt
from passlib.context import CryptContext
from app.config import settings
```

**`from datetime import datetime, timedelta`**
- `datetime` → Clase para representar un momento específico en el tiempo.
- `timedelta` → Representa una **duración** (ej: 60 minutos, 7 días).
- Los usamos para calcular cuándo expira el token: `ahora + 60 minutos`.

**`from jose import jwt`**
- `jose` → Librería Python de Python-JOSE (JavaScript Object Signing and Encryption).
- `jwt` → El submodulo para crear y verificar tokens JWT.
- Se instala con `pip install python-jose[cryptography]`.

**`from passlib.context import CryptContext`**
- `passlib` → Librería Python para hashing de contraseñas. Soporta muchos algoritmos.
- `CryptContext` → Gestiona uno o varios esquemas de hashing.

---

```python
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
```

**`CryptContext(schemes=["bcrypt"])`**
- Configura el contexto de hashing para usar exclusivamente bcrypt.
- `schemes=["bcrypt"]` → Lista de algoritmos permitidos. Podría incluir varios para migrar de algoritmos antiguos.
- `deprecated="auto"` → Marca automáticamente como "deprecados" los hashes generados con configuración más débil (ej: menor número de rounds).

---

### Bloque 2 — Verificar contraseña

```python
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)
```

**`verify_password`**
- Comprueba si la contraseña que el usuario introduce coincide con el hash almacenado.
- `pwd_context.verify(plain, hashed)` → Internamente:
  1. Extrae el salt del hash.
  2. Hashea `plain_password` con ese mismo salt.
  3. Compara el resultado con `hashed_password`.
  4. Devuelve `True` si coinciden.
- Se usa en `auth.py` al hacer login.

---

### Bloque 3 — Crear hash de contraseña

```python
def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)
```

**`get_password_hash`**
- Genera el hash bcrypt de la contraseña.
- Se usa al **registrar** un nuevo usuario.
- El resultado tiene la forma: `$2b$12$saltaleatorio$hashresultante`.

---

### Bloque 4 — Crear token JWT

```python
def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    return encoded_jwt
```

**`data: dict`**
- El payload del token. En esta app es `{"sub": "user@email.com"}`.
- `"sub"` → del inglés "subject". Es la convención JWT para identificar el sujeto del token.

**`expires_delta: timedelta | None = None`**
- Permite personalizar el tiempo de expiración. Si no se pasa, usa el valor de `config.py` (60 min).

**`to_encode = data.copy()`**
- Hacemos una copia para no mutar el diccionario original (buena práctica de inmutabilidad).

**`expire = datetime.utcnow() + timedelta(...)`**
- `datetime.utcnow()` → La hora actual en UTC (tiempo universal coordinado, sin zona horaria).
- JWT usa UTC para que el token sea válido independientemente de la zona horaria del servidor o cliente.

**`to_encode.update({"exp": expire})`**
- Añade la claim `"exp"` (expiration) al payload.
- La librería jose verifica automáticamente esta claim: si el tiempo actual es mayor que `exp`, el token es rechazado.

**`jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)`**
- Firma el payload con la SECRET_KEY usando HS256.
- Devuelve el token como string (la cadena `eyJ...`).

---

# `api/deps.py` — Análisis Línea por Línea

## ¿Qué es OAuth2?

**OAuth2** es un estándar de autorización. En este proyecto usamos el flujo más simple: **password flow** (usuario envía usuario+contraseña, recibe un token).

### Bloque 5 — OAuth2 Scheme

```python
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login/access-token")
```

**`OAuth2PasswordBearer`**
- Clase de FastAPI que implementa la extracción del token Bearer del header HTTP.
- Sabe que debe buscar la cabecera `Authorization: Bearer <token>`.
- Si la cabecera no existe, automáticamente devuelve `401 Unauthorized`.
- `tokenUrl` → La URL donde el cliente puede obtener un token. FastAPI la usa para la documentación Swagger (el botón "Authorize").

---

### Bloque 6 — Función get_current_user

```python
async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: AsyncSession = Depends(get_db)
) -> User:
```

**`token: Annotated[str, Depends(oauth2_scheme)]`**
- `Annotated[str, Depends(oauth2_scheme)]` → Sintaxis moderna de FastAPI para combinar el tipo y la dependencia.
- FastAPI llama a `oauth2_scheme` (que extrae el token del header) y lo pasa como `token`.

---

```python
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudieron validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
```

**`credentials_exception`**
- Excepción predefinida que se lanzará en cualquier caso de fallo de autenticación.
- Se define fuera del try/except para reutilizarla en múltiples puntos.
- `headers={"WWW-Authenticate": "Bearer"}` → Cabecera estándar HTTP que indica al cliente el esquema de autenticación requerido.

---

```python
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = TokenData(email=email)
    except JWTError:
        raise credentials_exception
```

**`jwt.decode(token, settings.SECRET_KEY, algorithms=[...])`**
- Decodifica y **verifica** el token JWT:
  1. Verifica la firma con `SECRET_KEY`.
  2. Verifica que no ha expirado (`exp`).
  3. Si algo falla → lanza `JWTError`.
- Devuelve el payload como diccionario Python.

**`payload.get("sub")`**
- Extrae el email del payload (guardado bajo la clave `"sub"` al crear el token).
- `.get()` devuelve `None` si la clave no existe (seguro vs error).

**`except JWTError:`**
- `JWTError` → Clase de python-jose que cubre todos los errores de JWT:
  - Token malformado.
  - Firma inválida (alguien lo manipuló).
  - Token expirado.
- En todos estos casos, devolvemos el mismo error genérico (no revelamos por qué falló).

---

```python
    result = await db.execute(
        select(User).where(User.email == token_data.email)
    )
    user = result.scalar_one_or_none()
    if user is None:
        raise credentials_exception
    return user
```

- Buscamos al usuario en la BD por su email (extraído del token).
- Si el usuario fue **borrado** después de que el token fue emitido, `user` será `None` y rechazamos.
- Si existe, lo devolvemos. FastAPI lo inyecta como `current_user` en los endpoints.

---

# `api/routes/auth.py` — Análisis Línea por Línea

### Bloque 7 — El endpoint de login

```python
@router.post("/login/access-token", response_model=Token)
async def login_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: AsyncSession = Depends(get_db)
):
```

**`OAuth2PasswordRequestForm`**
- Formulario estándar OAuth2 con dos campos: `username` y `password`.
- Espera datos como `application/x-www-form-urlencoded` (no JSON).
- En el frontend, Login.tsx usa `URLSearchParams` para enviar los datos en este formato.

---

```python
    result = await db.execute(
        select(User).where(User.email == form_data.username)
    )
    user = result.scalar_one_or_none()

    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
```

**`if not user or not verify_password(...)`**
- La validación combina dos checks en una línea:
  1. ¿El usuario existe? (`not user`)
  2. ¿La contraseña es correcta? (`not verify_password(...)`)
- Si cualquiera es falso, rechazamos con `401`.
- **Importante**: el mensaje de error es genérico ("Email o contraseña incorrectos") y no especifica cuál de los dos falló. Esto es una medida de seguridad: si dijéramos "ese email no existe", un atacante sabría qué emails están registrados.

---

```python
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=access_token_expires
    )
    return Token(access_token=access_token, token_type="bearer")
```

**`data={"sub": user.email}`**
- El payload del token. Solo guardamos el email (`"sub"`), no roles ni datos sensibles.
- Cuanto menos se guarda en el token, menos se expone si es interceptado.

**`Token(access_token=..., token_type="bearer")`**
- `Token` es un schema Pydantic que define la estructura de la respuesta.
- `token_type="bearer"` → El tipo de token estándar OAuth2. El cliente (frontend) lo usará para construir el header `Authorization: Bearer <token>`.
