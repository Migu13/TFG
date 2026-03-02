# docker-compose.yml — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

### ¿Qué es Docker?

Imagina que quieres cocinar una receta muy específica. Necesitas exactamente:
- Un horno marca X a 180°C
- Harina de una marca concreta
- Un molde de un tamaño específico

Si otra persona intenta hacer la misma receta en su casa, con su horno diferente y sus propios ingredientes, el resultado puede ser distinto o incluso puede fallar.

**Docker** resuelve este problema en el mundo del software. En vez de instalar Python, Node.js y PostgreSQL directamente en tu ordenador —donde pueden interferir entre sí o tener versiones incompatibles— **Docker crea "cajas" aisladas** llamadas contenedores que llevan dentro **todo lo que necesitan para funcionar**.

Estas cajas son idénticas en cualquier ordenador: en tu portátil, en el servidor de la universidad, en la nube de Amazon. Siempre funciona igual.

### ¿Qué es un Contenedor?

Un **contenedor** es un proceso aislado en el ordenador. Es parecido a una máquina virtual (como VirtualBox), pero mucho más ligero porque comparte el núcleo del sistema operativo del host en lugar de emular uno completo.

Características clave:
- **Aislado**: Lo que pasa dentro no afecta fuera y viceversa.
- **Reproducible**: Siempre se comporta igual.
- **Descartable**: Puedes destruirlo y recrearlo en segundos.

### ¿Qué es una Imagen Docker?

Si un contenedor es la "caja en ejecución", una **imagen** es el "molde" o "plantilla" para crear esas cajas. Una imagen define qué sistema operativo base usar, qué programas instalar y cómo configurarlos.

Las imágenes se pueden descargar de **Docker Hub** (el "App Store" de Docker) o construir tú mismo con un `Dockerfile`.

### ¿Qué es Docker Compose?

Nuestra aplicación necesita tres servicios que trabajen juntos: la base de datos, el backend y el frontend. Sin Docker Compose, tendríamos que arrancar cada contenedor manualmente con comandos largos, y coordinar que se conecten entre sí.

**Docker Compose** es una herramienta que lee un archivo llamado `docker-compose.yml` y:
1. Construye o descarga todas las imágenes necesarias.
2. Crea y arranca todos los contenedores en el orden correcto.
3. Crea una red privada para que los contenedores se vean entre sí por nombre.

Con un solo comando `docker compose up`, levantamos toda la aplicación.

---

## Análisis Línea por Línea

### Bloque 1 — Inicio del servicio de base de datos

```yaml
services:
  db:
    image: postgres:15-alpine
    container_name: vulnerability_manager_db
    environment:
```

**`services:`**
- Esta es la palabra clave raíz del archivo. Todo lo que sigue dentro define los "servicios" (contenedores) que Docker Compose gestionará.
- En YAML (el formato del archivo), la indentación (espacios) es parte de la sintaxis. Todo lo que esté indentado bajo `services:` es un servicio.

**`db:`**
- El nombre que nosotros le damos al servicio. Podríamos haberlo llamado `database`, `postgres`, o cualquier otra cosa. Docker Compose usará este nombre como **hostname** de red, es decir, los otros contenedores podrán conectarse a la base de datos escribiendo simplemente `db` como dirección.

**`image: postgres:15-alpine`**
- **`image:`**: Indica que este contenedor se construye a partir de una imagen existente descargada de Docker Hub (en vez de un `Dockerfile` propio).
- **`postgres`**: El nombre oficial de la imagen de PostgreSQL en Docker Hub.
- **`:15-alpine`**: La **etiqueta** (tag) de la imagen, que especifica la versión concreta.
  - `15` → versión 15 de PostgreSQL.
  - `alpine` → construida sobre Alpine Linux, una distribución Linux extremadamente ligera (~5 MB vs ~200 MB de Ubuntu).

**`container_name: vulnerability_manager_db`**
- Asigna un nombre fijo al contenedor. Sin esto, Docker genera uno aleatorio como `tfg_db_1`. El nombre fijo hace más fácil identificarlo al ejecutar `docker ps` o `docker logs`.

**`environment:`**
- Abre la sección de **variables de entorno**. Son como "configuraciones" que el programa lee al arrancar. Equivale a tener un archivo de configuración, pero pasado a través del sistema operativo.

---

### Bloque 2 — Variables de entorno y puertos de la BD

```yaml
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: vulnerability_manager
    ports:
      - "5432:5432"
```

**`POSTGRES_USER: postgres`**
- La imagen oficial de PostgreSQL lee esta variable al arrancar por primera vez y crea un superusuario con este nombre.
- Aquí llamamos al usuario `postgres` (convención habitual), pero podría ser cualquier nombre.

**`POSTGRES_PASSWORD: postgres`**
- La contraseña del usuario `postgres`. En producción real, esto debería ser una contraseña compleja guardada en secreto, nunca en texto plano en el repositorio.

**`POSTGRES_DB: vulnerability_manager`**
- El nombre de la base de datos que se creará automáticamente al iniciar el contenedor. Sin esta variable, tendríamos que crearla a mano con comandos SQL.

**`ports:`**
- Define el mapeo de puertos entre el host (tu ordenador) y el contenedor.

**`- "5432:5432"`**
- Formato: `"PUERTO_HOST:PUERTO_CONTENEDOR"`.
- PostgreSQL escucha internamente en el puerto 5432 (su estándar).
- Esto hace que el puerto 5432 de tu ordenador apunte al puerto 5432 del contenedor.
- Utilidad: Puedes conectarte a la base de datos desde herramientas externas como DBeaver o pgAdmin usando `localhost:5432`, exactamente igual que si PostgreSQL estuviera instalado directamente.

---

### Bloque 3 — Volúmenes y healthcheck de la BD

```yaml
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: [ "CMD-SHELL", "pg_isready -U postgres" ]
      interval: 10s
```

**`volumes:`**
- Un **volume** es un sistema de persistencia de datos. Por defecto, todo lo que escribes en un contenedor se pierde cuando el contenedor se elimina (los contenedores son efímeros por diseño).
- Con un volume, los datos se guardan en el host de forma permanente.

**`- postgres_data:/var/lib/postgresql/data`**
- Formato: `NOMBRE_VOLUMEN:RUTA_DENTRO_CONTENEDOR`.
- `postgres_data` es un volumen Docker con nombre (definido al final del archivo).
- `/var/lib/postgresql/data` es la carpeta interna donde PostgreSQL guarda todos sus archivos de datos (tablas, índices, etc.).
- Resultado: aunque borres y recrees el contenedor, tus datos de base de datos sobrevivirán.

**`healthcheck:`**
- Define cómo Docker sabe si el servicio está **realmente listo** para funcionar (vs simplemente "arrancado").
- Un contenedor puede estar "running" pero la aplicación dentro puede seguir inicializándose. El healthcheck resuelve esto.

**`test: [ "CMD-SHELL", "pg_isready -U postgres" ]`**
- El comando que Docker ejecutará para comprobar si el servicio está sano.
- `pg_isready` es una utilidad de PostgreSQL que devuelve código 0 (éxito) cuando la base de datos acepta conexiones.
- `-U postgres` → comprueba con el usuario `postgres`.

**`interval: 10s`**
- Docker ejecuta el healthcheck cada 10 segundos.

---

### Bloque 4 — Resto del healthcheck y servicio backend

```yaml
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
```

**`timeout: 5s`**
- Si el comando del healthcheck no responde en 5 segundos, se considera fallido en ese intento.

**`retries: 5`**
- Si el healthcheck falla 5 veces consecutivas, el contenedor se marca como `unhealthy`. Otros contenedores que dependan de él con `condition: service_healthy` no arrancarán.

**`backend:`**
- El segundo servicio: el servidor Python/FastAPI.

**`build:`**
- En vez de usar una imagen ya hecha (`image:`), le decimos a Docker que **construya** la imagen a partir de un Dockerfile.

**`context: ./backend`**
- El "contexto de construcción": la carpeta que Docker empaquetará y enviará al motor de construcción.
- `./backend` significa "la carpeta `backend` dentro del directorio donde está el `docker-compose.yml`".
- El `Dockerfile` del backend está en esa carpeta.

---

### Bloque 5 — Puertos y volúmenes del backend

```yaml
      dockerfile: Dockerfile
    container_name: vulnerability_manager_backend
    ports:
      - "8000:8000"
    volumes:
      - ./backend:/app
```

**`dockerfile: Dockerfile`**
- Especifica el nombre del archivo Dockerfile a usar. Si se llama `Dockerfile` (sin extensión, con mayúscula), es el valor por defecto y podría omitirse, pero lo ponemos explícito para claridad.

**`container_name: vulnerability_manager_backend`**
- Nombre fijo del contenedor del backend.

**`ports: - "8000:8000"`**
- El backend FastAPI escucha en el puerto 8000 internamente.
- Lo mapeamos al puerto 8000 del host para poder acceder desde el navegador a `http://localhost:8000`.

**`volumes: - ./backend:/app`**
- Monta la carpeta `./backend` del host dentro del contenedor como `/app`.
- Efecto crucial: **cuando editas un archivo Python en tu ordenador, el cambio se refleja inmediatamente dentro del contenedor** (ya que es la misma carpeta). Combinado con el `--reload` del servidor, el backend se reinicia automáticamente al detectar cambios en el código.
- Esto es el workflow de desarrollo: editas código, guardas, el servidor se recarga en ~1 segundo.

---

### Bloque 6 — Variables de entorno y dependencia del backend

```yaml
    environment:
      - DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped
```

**`environment: - DATABASE_URL=...`**
- Variables de entorno en formato `CLAVE=VALOR`.
- `DATABASE_URL` es la variable que FastAPI leerá para saber cómo conectarse a PostgreSQL. Nuestro código Python la lee con `settings.DATABASE_URL`.

Desglose de la URL de conexión:
```
postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager
│             │         │        │      │    │       │
│             │         │        │      │    │       └── Nombre de la BD
│             │         │        │      │    └────────── Puerto PostgreSQL
│             │         │        │      └─────────────── Hostname (nombre del servicio db en Docker)
│             │         │        └────────────────────── Contraseña
│             │         └─────────────────────────────── Usuario
│             └───────────────────────────────────────── Driver asíncrono
└─────────────────────────────────────────────────────── Dialecto SQL
```

**`depends_on:`**
- Define dependencias de arranque entre servicios.

**`db: condition: service_healthy`**
- El backend **no arrancará** hasta que el servicio `db` pase el healthcheck (es decir, hasta que PostgreSQL esté listo para aceptar conexiones).
- Sin esto, el backend podría arrancar, intentar conectarse a la BD que aún no está lista, fallar, y requerir reinicio manual.

**`restart: unless-stopped`**
- Si el contenedor falla por cualquier motivo, Docker lo reinicia automáticamente.
- `unless-stopped` significa: reinicia siempre excepto si el usuario lo detuvo manualmente con `docker compose stop`.

---

### Bloque 7 — Servicio frontend

```yaml
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: vulnerability_manager_frontend
    ports:
      - "5173:5173"
```

- El frontend sigue el mismo patrón que el backend.
- Puerto `5173`: es el puerto por defecto de **Vite**, el servidor de desarrollo de React. Así accedemos al frontend en `http://localhost:5173`.

---

### Bloque 8 — Volúmenes especiales del frontend

```yaml
    volumes:
      - ./frontend:/app
      - /app/node_modules
    environment:
      - VITE_API_URL=http://localhost:8000
    depends_on:
      - backend
    restart: unless-stopped
```

**`- ./frontend:/app`**
- Igual que en el backend: los cambios en el código fuente del frontend se reflejan al instante en el contenedor.

**`- /app/node_modules`**
- Esta línea es un truco importante. Cuando montamos `./frontend:/app`, **todo** el contenido de `./frontend` reemplaza `/app` dentro del contenedor, incluyendo `node_modules`.
- El problema: `node_modules` del host (Windows) tiene paquetes compilados para Windows, pero el contenedor es Linux. Son incompatibles.
- Añadiendo `- /app/node_modules` (sin ruta de host), le decimos a Docker: "Mantén el `node_modules` que instalaste en Linux dentro del contenedor, no lo sobreescribas".
- Se llama **volumen anónimo** y actúa como escudo.

**`VITE_API_URL=http://localhost:8000`**
- Variable de entorno para el frontend. Vite (el bundler de React) puede exponer variables de entorno al código del navegador si empiezan por `VITE_`.
- Define la URL base de la API del backend.

**`depends_on: - backend`**
- El frontend no arranca hasta que el backend esté levantado.

---

### Bloque 9 — Volúmenes con nombre

```yaml
volumes:
  postgres_data:
```

- Esta sección al final del archivo **declara** los volúmenes con nombre que se usan en los servicios.
- `postgres_data:` (con los dos puntos y sin valor) crea un volumen gestionado por Docker. Docker decidirá dónde guardarlo en el sistema operativo host (generalmente en `/var/lib/docker/volumes/` en Linux o en el área de datos de Docker Desktop en Windows/Mac).
- Para ver dónde están los datos: `docker volume inspect tfg_postgres_data`.
- Para borrarlos: `docker volume rm tfg_postgres_data` (¡irreversible!).

---

## Flujo de Datos

```
Tu ordenador (host)
│
├── docker-compose.yml          ← Orchestrador
│
├── ./backend/    ←──────────── montado en ──────→  contenedor backend (puerto 8000)
│                                                   │
│                                                   │ se conecta a
│                                                   ▼
├── postgres_data/ ←─────────── montado en ──────→  contenedor db (puerto 5432)
│
└── ./frontend/   ←──────────── montado en ──────→  contenedor frontend (puerto 5173)
                                                    │
                                                    │ hace peticiones a
                                                    ▼
                                              localhost:8000 (backend)
```

Cuando el usuario abre `http://localhost:5173` en su navegador:
1. El navegador pide el HTML/JS al frontend.
2. El JavaScript del frontend hace peticiones HTTP a `http://localhost:8000`.
3. El backend procesa las peticiones y consulta/escribe en `localhost:5432` (PostgreSQL).
4. Las respuestas vuelven al frontend que actualiza la pantalla.
