# backend/requirements.txt — Por qué cada librería y cómo funciona

---

## ¿Qué es esta pieza?

`requirements.txt` es el equivalente del `package.json` para Python. Lista **exactamente qué librerías externas** necesita el backend para funcionar, con sus versiones fijadas.

Al ejecutar `pip install -r requirements.txt`, pip descarga todas estas librerías de PyPI (Python Package Index, el repositorio oficial de paquetes Python).

**¿Por qué fijar versiones?** (`fastapi==0.109.0` en vez de `fastapi`)
- Sin versión fijada, al reconstruir el contenedor meses después, pip instalaría la versión más reciente, que puede tener cambios incompatibles.
- Versiones fijadas garantizan que el proyecto siempre se comporta igual sin importar cuándo se instala.

---

## `fastapi==0.109.0` — El framework web

### ¿Qué es FastAPI?

**FastAPI** es un framework web moderno para Python, creado por Sebastián Ramírez en 2018. Ha ganado enorme popularidad y es usado por empresas como Microsoft, Uber, Netflix y el equipo de ML de NASA.

### ¿Por qué FastAPI y no Django o Flask?

| Criterio | Flask | Django | FastAPI |
|---|---|---|---|
| **Velocidad** | Media | Media | ⚡ Muy alta (async nativo) |
| **Tipado** | No | No | ✅ Sí (Pydantic integrado) |
| **Documentación automática** | No | No | ✅ Swagger + ReDoc |
| **Async/await** | Limitado | Limitado | ✅ Nativo |
| **Curva de aprendizaje** | Baja | Alta | Media |
| **Para APIs REST** | ✅ Bueno | Excesivo | ✅ Perfecto |
| **Validación de datos** | Manual | Manual | ✅ Automática |

**FastAPI fue la elección correcta para este TFG porque:**
1. Es una **API REST** (no una web con HTML). Django incluye ORM, auth, admin, templates... todo lo que no necesitamos.
2. Las **operaciones de escaneo son asíncronas**: necesitamos `async/await` nativo.
3. La **documentación Swagger automática** facilita verificar la API durante el desarrollo.
4. Es **moderno y relevante** en el mercado laboral actual.

---

## `uvicorn[standard]==0.27.0` — El servidor ASGI

**Uvicorn** es el servidor que ejecuta la aplicación FastAPI. Es como el motor que hace funcionar una aplicación.

**¿Por qué Uvicorn y no Gunicorn?**
- Gunicorn usa el modelo **WSGI** (síncrono): para cada petición, bloquea un proceso.
- Uvicorn usa **ASGI** (asíncrono): un solo proceso puede manejar miles de peticiones concurrentes.
- FastAPI requiere ASGI.

**`[standard]`** → Instala extras opcionales de Uvicorn:
- `websockets` → Soporte para conexiones WebSocket.
- `httptools` → Parser HTTP más rápido (escrito en C).
- `uvloop` → Bucle de eventos más rápido que el de Python por defecto (solo en Linux).

---

## `sqlalchemy==2.0.25` — El ORM

**SQLAlchemy** es el ORM más usado en Python. Creado en 2006, ha evolucionado hasta la versión 2.0 que usamos, que añade soporte completo para `async/await`.

**¿Por qué SQLAlchemy y no psycopg2 directamente?**
- `psycopg2` es un driver puro para PostgreSQL. Para nada más.
- Con psycopg2: `cursor.execute("SELECT * FROM targets WHERE id = %s", (target_id,))` → strings SQL manuales.
- Con SQLAlchemy: `select(Target).where(Target.id == target_id)` → Python puro.
- SQLAlchemy previene SQL Injection automáticamente.

---

## `psycopg2-binary==2.9.9` — El driver PostgreSQL síncrono

Es el driver que SQLAlchemy usa internamente para conectarse a PostgreSQL con la API **síncrona**.

**¿Por qué si usamos async?**
- Alembic (las migraciones) usa la API síncrona. Necesita psycopg2.
- La versión `binary` incluye las librerías C de PostgreSQL compiladas, sin necesitar instalar nada del sistema.

---

## `asyncpg==0.29.0` — El driver PostgreSQL asíncrono

El driver que SQLAlchemy usa para la API **asíncrona** (la que usan los endpoints FastAPI).

**asyncpg vs psycopg2:**
- asyncpg está escrito desde cero en Cython (Python compilado a C) y tiene soporte nativo para `async/await`.
- Es **significativamente más rápido** que psycopg2 en operaciones asíncronas.
- No puede usarse directamente (API diferente a psycopg2), pero SQLAlchemy lo abstrae.

---

## `pydantic==2.5.3` — Validación de datos

**Pydantic** es la librería de validación de datos de Python basada en type hints.

¿Por qué es especial?
- La versión 2 (que usamos) está escrita en **Rust** (un lenguaje de programación muy rápido). El núcleo de validación es ~50x más rápido que Pydantic v1.
- FastAPI la usa internamente para validar todos los payloads de entrada y salida.

---

## `pydantic-settings==2.1.0` — Configuración tipada

Extensión de Pydantic para leer configuración de variables de entorno. Usada en `config.py`.

¿Por qué no `python-dotenv` solo?
- `python-dotenv` solo lee el archivo `.env` y lo mete en `os.environ`.
- `pydantic-settings` hace eso Y valida los tipos Y proporciona autocompletado.

---

## `alembic==1.13.1` — Migraciones de base de datos

**Alembic** gestiona los cambios evolucionales del esquema de la base de datos.

### ¿Qué es una migración?

Imagina que tu aplicación está en producción con usuarios reales. Tienes la tabla `targets`. Necesitas añadir una columna nueva `priority`.

**Sin migraciones:**
```sql
ALTER TABLE targets ADD COLUMN priority INTEGER;
```
→ Lo ejecutas manualmente en el servidor. Si algo falla, es difícil revertir. No hay historial.

**Con Alembic:**
```python
# alembic/versions/abc123_add_priority.py
def upgrade():
    op.add_column('targets', sa.Column('priority', sa.Integer()))
def downgrade():
    op.drop_column('targets', 'priority')
```
→ `alembic upgrade head` aplica el cambio.
→ `alembic downgrade -1` lo revierte.
→ Historial completo de todos los cambios de la BD.

---

## `bcrypt==4.0.1` + `passlib[bcrypt]==1.7.4` — Hash de contraseñas

Dos paquetes que trabajan juntos:

**`bcrypt`**
- La implementación de C del algoritmo bcrypt.
- Muy rápido y seguro.

**`passlib[bcrypt]`**
- Abstracción de alto nivel para múltiples algoritmos de hash.
- `[bcrypt]` → Instala el addon de bcrypt para passlib.
- Pasamos toda la lógica a través de `passlib.context.CryptContext` porque:
  1. API más simple y segura que llamar bcrypt directamente.
  2. Soporte para múltiples algoritmos simultáneamente (útil para migrar de md5 a bcrypt).
  3. Detecta automáticamente hashes "débiles" y los marca para rehashing.

---

## `python-jose[cryptography]==3.3.0` — JWT

**python-jose** (JOSE = JSON Object Signing and Encryption) implementa los estándares de JWT.

**`[cryptography]`** → Instala el backend de criptografía de Python (más rápido y más algoritmos):
- Sin él: solo HS256 (HMAC + SHA-256), usando biblioteca `rsa` lenta.
- Con él: HS256, RS256, ES256... usando `cryptography` (bindings de OpenSSL).

---

## `python-multipart==0.0.6` — Formularios

**¿Por qué este paquete?**
- El endpoint de login usa `application/x-www-form-urlencoded` (formulario, no JSON).
- FastAPI necesita `python-multipart` para parsear este tipo de datos.
- Sin este paquete, el endpoint de login devolvería un error 422.

---

## `email-validator==2.1.0` — Validación de emails

Permite que Pydantic valide que un campo es un email real con formato correcto:

```python
from pydantic import EmailStr

class UserCreate(BaseModel):
    email: EmailStr  # ← Requiere email-validator
```

Sin este paquete, `EmailStr` de Pydantic lanza un error de importación.

---

## `python-nmap==0.7.1` — Integración con Nmap

**python-nmap** es un wrapper Python sobre la herramienta de línea de comandos `nmap`.

**¿Cómo funciona internamente?**
1. `scanner.scan(hosts="192.168.1.1", arguments="-sV")` → ejecuta el proceso `nmap -sV 192.168.1.1`.
2. Captura la salida XML de Nmap (`nmap --output-format XML`).
3. Parsea el XML con `xml.etree.ElementTree` (librería estándar de Python).
4. Devuelve un diccionario Python con la estructura que usamos en `nmap_scanner.py`.

**¿Por qué no usar Nmap directamente desde subprocess?**
```python
# Sin python-nmap (más verboso y propenso a errores)
import subprocess, xml.etree.ElementTree as ET

result = subprocess.run(['nmap', '-sV', '-oX', '-', '192.168.1.1'], capture_output=True)
tree = ET.fromstring(result.stdout)
# ... parsear el XML manualmente (cientos de líneas)
```

```python
# Con python-nmap (simple)
import nmap
scanner = nmap.PortScanner()
scanner.scan('192.168.1.1', arguments='-sV')
data = scanner['192.168.1.1']['tcp']  # Resultado ya estructurado
```

---

## `python-dotenv==1.0.0` — Archivos .env

Lee archivos `.env` y carga las variables en `os.environ` antes de que la aplicación arranque.

Aunque `pydantic-settings` también puede leer `.env`, este paquete garantiza la compatibilidad.

---

## Resumen: La cadena completa del backend

```
Usuario HTTP Request
        │
        ▼ uvicorn (servidor ASGI)
        │ Recibe la conexión TCP/IP
        │
        ▼ fastapi (framework)
        │ Parsea la ruta y el método HTTP
        │ Llama a la función del endpoint
        │
        ▼ pydantic (validación)
        │ Valida el cuerpo JSON de entrada
        │
        ▼ python-jose (si requiere auth)
        │ Decodifica y verifica el JWT
        │
        ▼ sqlalchemy + asyncpg (base de datos)
        │ Genera el SQL
        │ Envía la query a PostgreSQL
        │ Recibe y mapea los resultados a objetos Python
        │
        ▼ python-nmap (si es un escaneo)
        │ Ejecuta el proceso nmap
        │ Parsea el XML de resultado
        │
        ▼ pydantic (serialización de respuesta)
        │ Convierte el objeto Python a JSON
        │
        ▼ uvicorn
        │ Envía la respuesta HTTP
        │
Usuario HTTP Response
```
