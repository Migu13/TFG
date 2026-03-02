# backend/app/main.py — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

`main.py` es el **punto de entrada** del backend. Es el primer archivo que ejecuta Python al arrancar el servidor. Su función es:

1. Crear la aplicación FastAPI.
2. Configurar el middleware (intermediario que procesa todas las peticiones).
3. Registrar los módulos de rutas (endpoints).
4. Definir endpoints básicos de comprobación.

Piénsalo como la **recepción de un hotel**: es donde llegan todas las peticiones del mundo exterior, se registran, y se dirigen al departamento correcto.

---

### ¿Qué es FastAPI?

**FastAPI** es un framework (marco de trabajo) Python para construir APIs web. Un framework es una colección de herramientas, convenciones y código reutilizable que te evita escribir todo desde cero.

¿Por qué FastAPI y no Django o Flask?
- **Velocidad**: Es uno de los frameworks Python más rápidos gracias a la programación asíncrona.
- **Tipado**: Usa las anotaciones de tipo de Python para validar datos automáticamente. Si alguien envía un texto donde se espera un número, FastAPI rechaza la petición automáticamente con un error descriptivo.
- **Documentación automática**: Genera una interfaz web interactiva en `/docs` donde puedes probar la API sin necesidad de Postman u otras herramientas.
- **Moderno**: Usa `async/await` nativamente, crucial para operaciones de red concurrentes.

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
```

**`from`**
- Palabra clave de Python que indica de dónde importar algo.
- Formato: `from MODULO import NOMBRE`.

**`fastapi`**
- El nombre del paquete instalado con `pip install fastapi` (está en `requirements.txt`).
- Los paquetes en Python son colecciones de código reutilizable.

**`import FastAPI`**
- `FastAPI` es la clase principal del framework. Crear una instancia de esta clase es lo que crea la aplicación web.

**`from fastapi.middleware.cors import CORSMiddleware`**
- `fastapi.middleware.cors` → Subpaquete de FastAPI que contiene el middleware de CORS.
- `CORSMiddleware` → La clase que implementa la política de CORS.

> **💡 Concepto: Middleware**
> Un **middleware** es un "intermediario" que se inserta en el flujo de cada petición HTTP. Cada petición que llega al servidor pasa por el middleware antes de llegar al endpoint, y cada respuesta pasa por él antes de volver al cliente. Sirve para añadir funcionalidad global como: autenticación, logs, compresión, manejo de errores, o CORS.

---

```python
from app.api.routes import targets, auth, users
```

**`from app.api.routes`**
- `app` → La carpeta principal de la aplicación (también un módulo Python gracias a que tiene `__init__.py`).
- `api.routes` → Subcarpeta `api/routes/` dentro de `app/`.
- Ruta en el sistema de archivos: `backend/app/api/routes/`

**`import targets, auth, users`**
- Importa tres módulos Python: cada uno corresponde a un archivo en `app/api/routes/`:
  - `targets.py` → Endpoints de gestión de objetivos (el corazón de la app).
  - `auth.py` → Endpoints de autenticación (login, tokens).
  - `users.py` → Endpoints de gestión de usuarios.

> **💡 Concepto: Separación de Responsabilidades**
> Dividir los endpoints en archivos separados según su dominio es una buena práctica llamada "separación de responsabilidades". Facilita encontrar el código relevante y permite que múltiples desarrolladores trabajen en paralelo sin pisarse.

---

### Bloque 2 — Creación de la aplicación

```python
app = FastAPI(
    title="Vulnerability Manager API",
    description="API para gestión de vulnerabilidades",
    version="1.0.0"
)
```

**`app`**
- Variable Python que almacena la instancia de FastAPI. Se podría llamar de cualquier otra manera, pero `app` es la convención universalmente aceptada.
- Esta variable es la que referencia uvicorn con `app.main:app`.

**`FastAPI(...)`**
- Llamar a `FastAPI()` con paréntesis crea una instancia de la clase. En Python, llamar a una clase con paréntesis invoca su método `__init__()` (el constructor).

**`title="Vulnerability Manager API"`**
- Parámetro con nombre (keyword argument). `title=` es el nombre de la variable dentro de `FastAPI`.
- Este texto aparece como título en la documentación automática de Swagger UI (en `http://localhost:8000/docs`).

**`description=`**
- Descripción que aparece en Swagger UI. Ayuda a entender para qué sirve la API.

**`version="1.0.0"`**
- La versión de la API. Sigue el estándar **SemVer** (Semantic Versioning): `MAJOR.MINOR.PATCH`.

---

### Bloque 3 — Configuración de CORS

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
    ],
```

**`app.add_middleware(...)`**
- Método de la instancia `app` que registra un middleware.
- El middleware se ejecutará para **cada petición** que llegue al servidor.

**`CORSMiddleware`**
- El primer argumento es la clase del middleware a usar.

> **💡 Concepto: CORS (Cross-Origin Resource Sharing)**
> Por seguridad, los navegadores web implementan la "política del mismo origen": JavaScript solo puede hacer peticiones HTTP al mismo dominio desde el que se cargó la página.
>
> Problema: Nuestro frontend está en `http://localhost:5173` y el backend en `http://localhost:8000`. Son **orígenes distintos** (diferente puerto = diferente origen).
>
> Sin CORS configurado, el navegador bloquearía todas las peticiones del frontend al backend con un error de tipo "CORS error".
>
> `CORSMiddleware` añade las cabeceras HTTP necesarias (`Access-Control-Allow-Origin`) para decirle al navegador: "Está permitido que `localhost:5173` haga peticiones a este servidor".

**`allow_origins=[...]`**
- Lista de orígenes que tienen permiso de hacer peticiones a este backend.
- `"http://localhost:5173"` → El servidor de desarrollo de Vite (React).
- `"http://localhost:3000"` → Otro puerto habitual de desarrollo (Create React App).

---

```python
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**`allow_credentials=True`**
- Permite que las peticiones incluyan **credenciales**: cookies, cabeceras de autorización (como nuestro `Authorization: Bearer token`).
- Si esto fuera `False`, el token JWT en la cabecera no se enviaría y la autenticación no funcionaría.

**`allow_methods=["*"]`**
- `["*"]` es un comodín que significa "todos".
- Permite todos los métodos HTTP: GET, POST, PUT, DELETE, PATCH, OPTIONS, etc.
- Para mayor seguridad, se podría limitar a `["GET", "POST", "DELETE"]`.

**`allow_headers=["*"]`**
- Permite todas las cabeceras HTTP en las peticiones.
- Necesario para que la cabecera `Authorization: Bearer ...` pueda llegar al servidor.

---

### Bloque 4 — Registro de rutas

```python
app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
app.include_router(targets.router, prefix="/api/v1/targets", tags=["targets"])
```

**`app.include_router(...)`**
- Registra un "sub-router" en la aplicación principal.
- Un `APIRouter` (definido en cada archivo de rutas) es como una mini-aplicación FastAPI con sus propios endpoints.
- `include_router` los incorpora todos bajo la aplicación principal.

**`auth.router`**
- `auth` es el módulo importado antes.
- `.router` accede a la variable `router` dentro de ese módulo (que es una instancia de `APIRouter`).

**`prefix="/api/v1/auth"`**
- Todos los endpoints definidos en `auth.router` tendrán este prefijo antepuesto a su ruta.
- Ejemplo: si `auth.router` define `@router.post("/login")`, la URL completa será `/api/v1/auth/login`.

**¿Por qué `/api/v1/...`?**
- `/api` → Distingue los endpoints de la API de otros recursos (HTML, archivos estáticos, etc.).
- `/v1` → Versión de la API. Si en el futuro cambias la API de forma incompatible, puedes añadir `/v2` manteniendo `/v1` activo para clientes antiguos.

**`tags=["auth"]`**
- Etiquetas para agrupar endpoints en la documentación Swagger. Todos los endpoints de auth aparecerán bajo la sección "auth" en `localhost:8000/docs`.

---

### Bloque 5 — Endpoints de utilidad

```python
@app.get("/")
async def root():
    return {"message": "Backend funcionando"}
```

**`@app.get("/")`**
- Esto es un **decorador** de Python.

> **💡 Concepto: Decoradores**
> Un **decorador** es una función que "envuelve" a otra función para añadirle comportamiento. Se escribe con `@` antes y encima de la función que decora.
>
> `@app.get("/")` hace dos cosas:
> 1. Registra la función `root` como el handler del método GET en la ruta `"/"`.
> 2. Añade lógica automática: validación, serialización de la respuesta, documentación.
>
> Sin el decorador, `root` sería una función Python normal que nadie llama cuando llega una petición HTTP.

**`async def root():`**
- `async` → La función es asíncrona. Puede ser "pausada" para dejar que otras corrutinas se ejecuten.
- `def` → Define una función en Python.
- `root` → Nombre de la función (podría ser cualquier nombre).
- `():` → La función no recibe parámetros.

**`return {"message": "Backend funcionando"}`**
- FastAPI serializa automáticamente el diccionario Python a JSON y lo envía como respuesta.
- `{"message": "Backend funcionando"}` en Python → `{"message": "Backend funcionando"}` en JSON.

---

```python
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "vulnerability-manager-backend"}
```

**`/health`**
- Un endpoint estándar de "health check". Docker, Kubernetes y otros sistemas lo consultan periódicamente para saber si el servicio está funcionando.
- Si responde 200 OK → servicio sano.
- Si no responde → el sistema puede reiniciar el contenedor automáticamente.

---

## Flujo de Datos

```
[Petición HTTP llega al servidor]
         │
         ▼
[CORSMiddleware]
   ┌─────────────────────────────────────────┐
   │ ¿El origen está en allow_origins?       │
   │ ¿El método está permitido?              │
   │ Si no → rechaza con 403 Forbidden       │
   └─────────────────────────────────────────┘
         │ (si pasa)
         ▼
[FastAPI enruta la petición]
   ┌─────────────────────────────────────────┐
   │ GET  /              → root()            │
   │ GET  /health        → health_check()    │
   │ *    /api/v1/auth/* → auth.router       │
   │ *    /api/v1/users/*→ users.router      │
   │ *    /api/v1/targets/*→targets.router   │
   └─────────────────────────────────────────┘
         │
         ▼
[Función del endpoint correspondiente]
         │
         ▼
[Respuesta JSON al cliente]
```
