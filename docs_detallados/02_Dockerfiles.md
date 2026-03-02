# Dockerfiles — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

### ¿Qué es un Dockerfile?

Un **Dockerfile** es un archivo de texto con instrucciones paso a paso para construir una **imagen Docker**. Es como una receta de cocina:

1. "Empieza con esta base de ingredientes" (`FROM`)
2. "Instala estos programas" (`RUN`)
3. "Copia estos archivos" (`COPY`)
4. "Cuando arranques, ejecuta esto" (`CMD`)

Cuando ejecutas `docker build`, Docker lee el Dockerfile de arriba a abajo y ejecuta cada instrucción, creando capas apiladas. El resultado es una imagen inmutable que se puede compartir y ejecutar en cualquier máquina.

### Concepto Clave: Capas y Caché de Docker

Cada instrucción en el Dockerfile crea una **capa**. Docker guarda en caché cada capa. Si una capa no ha cambiado entre construcciones, Docker la reutiliza en vez de recalcularla.

Esto es crucial para la velocidad: si cambias una línea de código Python pero no las dependencias, Docker no reinstala las dependencias (esa capa no cambió). Solo reconstruye las capas a partir del punto de cambio.

**Por eso el orden importa**: siempre ponemos lo que cambia menos frecuentemente (instalar dependencias) antes de lo que cambia más frecuentemente (copiar el código fuente).

---

## El Dockerfile del Backend — Análisis Línea por Línea

```dockerfile
FROM python:3.11-slim
```

**`FROM`**
- La primera instrucción obligatoria de todo Dockerfile.
- Significa "construye esta imagen encima de esta otra imagen base".
- Piénsalo como instalar un sistema operativo antes de instalar tus programas.

**`python:3.11-slim`**
- `python` → Imagen oficial de Python en Docker Hub (mantenida por la fundación Python).
- `3.11` → Versión específica de Python. Usamos una versión fija, no `latest`, para garantizar reproducibilidad. Una imagen `latest` hoy puede ser 3.12 y dentro de un mes 3.13, potencialmente rompiendo el código.
- `slim` → Variante reducida de la imagen. La imagen completa incluye compiladores y herramientas de desarrollo que no necesitamos en producción. `slim` solo incluye lo imprescindible para ejecutar Python, ahorrando cientos de MB.

---

```dockerfile
RUN apt-get update && apt-get install -y nmap && rm -rf /var/lib/apt/lists/*
```

**`RUN`**
- Ejecuta un comando de shell durante la **construcción** de la imagen (no cuando el contenedor arranca).
- El resultado de este comando se guarda como una nueva capa de la imagen.

**`apt-get update`**
- `apt-get` es el gestor de paquetes de Debian/Ubuntu (el sistema operativo base de la imagen `python:3.11-slim`).
- `update` descarga la lista de paquetes disponibles desde los repositorios. Es como "refrescar" el catálogo de aplicaciones antes de instalar algo.
- Sin esto, `apt-get install` no sabría qué versión está disponible.

**`&&`**
- Operador de shell: ejecuta el siguiente comando **solo si el anterior tuvo éxito** (código de salida 0).
- Encadenar todos los comandos en un solo `RUN` con `&&` es una buena práctica porque crea **una sola capa** en vez de tres. Menos capas = imagen más pequeña.

**`apt-get install -y nmap`**
- `install` → Instala el paquete.
- `-y` → Responde "yes" automáticamente a todas las preguntas de confirmación. Sin esto, la instalación se quedaría esperando input del usuario durante la construcción (que es un proceso no-interactivo).
- `nmap` → La herramienta de escaneo de red que es el corazón del proyecto.

**`rm -rf /var/lib/apt/lists/*`**
- `rm` → `remove` (eliminar).
- `-r` → recursivamente (elimina carpetas y su contenido).
- `-f` → force (sin pedir confirmación).
- `/var/lib/apt/lists/*` → Los archivos temporales que `apt-get update` descargó.
- ¿Por qué borramos esto? Porque son datos temporales que no necesitamos en la imagen final. Eliminarlos reduce el tamaño de la imagen Docker de forma significativa.

---

```dockerfile
WORKDIR /app
```

**`WORKDIR`**
- Establece el **directorio de trabajo** para todas las instrucciones siguientes (`RUN`, `COPY`, `CMD`).
- Equivale a ejecutar `cd /app` antes de cada instrucción.
- Si la carpeta `/app` no existe, `WORKDIR` la crea automáticamente.
- ¿Por qué `/app`? Por convención. Podría ser `/code`, `/srv`, o cualquier ruta. La clave es que sea un lugar limpio y específico para nuestra aplicación, separado de los archivos del sistema operativo.

---

```dockerfile
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
```

**`COPY requirements.txt .`**
- `COPY` → Copia archivos desde el contexto de construcción (tu carpeta `backend/` local) al sistema de archivos del contenedor.
- `requirements.txt` → El archivo fuente (en el host).
- `.` → El destino: el directorio actual dentro del contenedor (que es `/app` gracias al `WORKDIR`).
- Esto copia `backend/requirements.txt` → `/app/requirements.txt`.

**¿Por qué copiar solo `requirements.txt` y no todo el código todavía?**
De esta forma, la capa de instalación de dependencias solo se invalida si cambia `requirements.txt`. Si cambias solo un archivo Python (cosa que sucede decenas de veces al día), Docker reutiliza la capa de dependencias instaladas en caché → construcción en segundos en vez de minutos.

**`pip install --no-cache-dir -r requirements.txt`**
- `pip` → El gestor de paquetes de Python (como npm para JavaScript, o apt para el sistema).
- `install` → Instala paquetes.
- `--no-cache-dir` → No guarda los archivos de instalación descargados en caché local. En una imagen Docker, esta caché nunca se reutiliza entre builds, así que solo ocupa espacio inútilmente. Eliminarla reduce el tamaño de la imagen.
- `-r requirements.txt` → Instala todos los paquetes listados en el archivo `requirements.txt`. La flag `-r` es abreviatura de `--requirement`.

---

```dockerfile
COPY . .
```

**Segunda instrucción `COPY`**
- Ahora sí copiamos **todo** el código fuente.
- Primer `.` → Todo en el contexto de construcción (la carpeta `backend/`).
- Segundo `.` → El directorio actual en el contenedor (`/app`).
- Resultado: el código de `backend/` queda en `/app/` dentro del contenedor.

---

```dockerfile
EXPOSE 8000
```

**`EXPOSE`**
- Documenta que el proceso dentro del contenedor escuchará en el puerto 8000.
- **Importante**: `EXPOSE` es solo documentación. No abre el puerto al exterior. Para eso está la sección `ports:` en `docker-compose.yml`.
- Es buena práctica incluirlo para que otras personas que lean el Dockerfile sepan en qué puerto trabaja la aplicación.

---

```dockerfile
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

**`CMD`**
- El comando que se ejecuta cuando el contenedor **arranca**. Es el "proceso principal" del contenedor.
- Si este proceso termina, el contenedor se detiene.
- Se usa en formato JSON (`["cmd", "arg1", "arg2"]`) para evitar que el comando se envuelva en un shell (más eficiente y limpio).

**`"uvicorn"`**
- **Uvicorn** es un servidor web para Python, diseñado específicamente para aplicaciones asíncronas (ASGI). FastAPI requiere un servidor ASGI para funcionar.
- ASGI (Asynchronous Server Gateway Interface) es el estándar moderno para aplicaciones Python asíncronas.

**`"app.main:app"`**
- Le dice a uvicorn dónde encontrar la aplicación FastAPI.
- `app.main` → El módulo Python: la carpeta `app/`, el archivo `main.py`.
- `:app` → La variable dentro de `main.py` que es la instancia de `FastAPI`.
- Es como decirle: "Busca en el archivo `app/main.py` la variable llamada `app`".

**`"--host", "0.0.0.0"`**
- Por defecto, uvicorn escucha solo en `127.0.0.1` (localhost), lo que significa que solo acepta conexiones desde el mismo contenedor.
- `0.0.0.0` significa "escucha en todas las interfaces de red disponibles".
- Esto es necesario para que Docker pueda redirigir el tráfico externo al proceso dentro del contenedor.

**`"--port", "8000"`**
- Puerto en el que uvicorn escucha. Debe coincidir con el `EXPOSE 8000` y el mapeo en `docker-compose.yml`.

**`"--reload"`**
- El modo de recarga automática: uvicorn monitorea los archivos Python y reinicia el servidor automáticamente cuando detecta cambios.
- Fundamental para el desarrollo: guardas el archivo, y en ~1 segundo el servidor refleja los cambios.
- **No usar en producción**: consume más recursos y puede causar problemas de concurrencia.

---

## El Dockerfile del Frontend — Análisis Línea por Línea

```dockerfile
FROM node:20-alpine
```

**`node:20-alpine`**
- `node` → Imagen oficial de Node.js en Docker Hub. Incluye Node.js y npm.
- `20` → Versión 20 de Node.js (LTS — Long Term Support, versión con soporte extendido, la más estable).
- `alpine` → Versión basada en Alpine Linux para máxima ligereza.

---

```dockerfile
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
```

**`package.json`**
- El archivo que lista todas las dependencias del proyecto de JavaScript (React, axios, etc.) y los scripts disponibles (`npm run dev`, `npm run build`).

**`package-lock.json*`**
- El `*` al final es un glob (comodín): hace que la instrucción funcione aunque `package-lock.json` no exista.
- `package-lock.json` fija las versiones exactas de todas las dependencias y sus sub-dependencias. Garantiza que todos los desarrolladores instalen exactamente las mismas versiones.

**`./`**
- El directorio actual del contenedor (`/app`). Es equivalente al punto (`.`) del backend.

**`npm install`**
- `npm` → Node Package Manager. El equivalente de `pip` para JavaScript.
- `install` → Lee `package.json` y descarga todas las dependencias listadas en la carpeta `node_modules/`.

---

```dockerfile
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]
```

**`COPY . .`**
- Copia todo el código fuente del frontend al contenedor.

**`EXPOSE 5173`**
- Puerto 5173: el puerto por defecto de **Vite**, el servidor de desarrollo de React.

**`CMD ["npm", "run", "dev"]`**
- `npm run dev` → Ejecuta el script `dev` definido en `package.json`.
- Este script lanza el servidor de desarrollo **Vite**, que:
  - Sirve la aplicación React en `http://localhost:5173`.
  - Actualiza el navegador automáticamente cuando cambias el código (HMR: Hot Module Replacement).
  - Es extremadamente rápido porque solo recarga los módulos que cambiaron.

---

## Flujo de Datos

```
docker compose build
    │
    ├── Lee backend/Dockerfile
    │       FROM python:3.11-slim   ← descarga de Docker Hub
    │       RUN apt-get install nmap ← instala en la imagen
    │       COPY requirements.txt   ← copia del host
    │       RUN pip install         ← instala en la imagen
    │       COPY . .                ← copia código
    │       → imagen: vulnerability_manager_backend_image
    │
    └── Lee frontend/Dockerfile
            FROM node:20-alpine      ← descarga de Docker Hub
            COPY package.json        ← copia del host
            RUN npm install          ← instala en la imagen
            COPY . .                 ← copia código
            → imagen: vulnerability_manager_frontend_image

docker compose up
    │
    ├── Arranca contenedor db     (usando imagen postgres:15-alpine)
    ├── Arranca contenedor backend (usando imagen construida)
    │       CMD: uvicorn app.main:app --reload → servidor Python en :8000
    └── Arranca contenedor frontend (usando imagen construida)
            CMD: npm run dev → servidor Vite en :5173
```
