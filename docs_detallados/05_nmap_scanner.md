# backend/app/services/nmap_scanner.py — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

Este archivo es el **corazón técnico del TFG**. Contiene la lógica que realmente lanza un escaneo de seguridad de red y procesa sus resultados.

### ¿Qué es Nmap?

**Nmap** (Network Mapper) es la herramienta de exploración de redes más utilizada en el mundo de la ciberseguridad. Fue creada en 1997 por Gordon "Fyodor" Lyon y es **open source**. Es una herramienta de línea de comandos (CLI):

```bash
$ nmap -sV 192.168.1.1
```

Internamente, Nmap:
1. Envía paquetes de red a los puertos del objetivo.
2. Analiza las respuestas (o la ausencia de ellas).
3. Determina qué puertos están abiertos y qué servicio corre en cada uno.

### ¿Qué es un puerto de red?

Un **puerto** es un número entre 0 y 65535 que identifica un proceso específico en un ordenador.

Piénsalo como un edificio de oficinas: la dirección IP es el número del edificio, y el puerto es el número de la oficina. Cuando envías correo (datos), necesitas saber tanto el edificio como la oficina.

| Puerto | Servicio |
|--------|----------|
| 22     | SSH — acceso remoto seguro |
| 80     | HTTP — páginas web |
| 443    | HTTPS — páginas web seguras |
| 3306   | MySQL — base de datos |
| 5432   | PostgreSQL — base de datos |

Cuando Nmap dice "el puerto 80 está abierto", significa que hay un proceso (probablemente un servidor web) esperando conexiones en ese puerto.

### ¿Qué es el flag -sV?

El argumento de Nmap `-sV` activa la **detección de versiones de servicios**. Sin él, Nmap solo dice "el puerto 80 está abierto". Con `-sV`:
- Detecta qué software específico está corriendo: "Apache httpd 2.4.51"
- Detecta la versión exacta: "2.4.51"
- Esto es crucial en ciberseguridad: podemos buscar vulnerabilidades conocidas para esa versión exacta.

---

## Concepto: Programación Asíncrona

Este es el concepto más técnico del archivo, y el más importante de entender para explicarlo en el tribunal.

### Analogía del camarero

**Síncrono (bloqueante)**:
El camarero toma el pedido de la mesa 1, va a la cocina, se queda parado esperando 30 minutos a que el plato esté listo, lo lleva a la mesa 1, y solo entonces atiende a la mesa 2.

Las mesas 2, 3 y 4 están esperando. El camarero está "bloqueado".

**Asíncrono (no bloqueante)**:
El camarero toma el pedido de la mesa 1, lo entrega en la cocina, y mientras la cocina trabaja, el camarero atiende a las mesas 2, 3 y 4. Cuando la cocina avisa que el plato de la mesa 1 está listo, el camarero lo lleva.

Nadie espera. El camarero rinde mucho más.

### En código Python

`async def` y `await` implementan este patrón:

```python
async def mi_funcion():
    resultado = await operacion_lenta()  # El servidor puede atender otras peticiones mientras espera
    return resultado
```

**`async def`** → Declara que esta función puede "pausarse" para dejar que otras corrutinas se ejecuten.

**`await`** → "Espera aquí hasta que esto termine, pero sin bloquear el bucle de eventos. Mientras, atiende otras peticiones."

### El problema con Nmap

Nmap es una herramienta antigua, **síncrona** (bloqueante). No tiene soporte nativo para `async/await`. Si llamamos a Nmap directamente en una función async:

```python
async def start_scan():
    scanner.scan()  # ← BLOQUEA el servidor entero durante minutos
```

El servidor dejaría de responder a todos los demás usuarios durante el escaneo. Nadie podría ver la interfaz, hacer login, ni nada.

### La solución: `run_in_executor`

```python
await loop.run_in_executor(None, funcion_bloqueante, argumento)
```

`run_in_executor` lanza la función bloqueante en un **hilo separado** (thread) del sistema operativo. El hilo trabaja en paralelo mientras el bucle de eventos principal sigue libre para atender otras peticiones HTTP.

Cuando el hilo termina, devuelve el control al bucle de eventos con el resultado.

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```python
import nmap
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.target import Target
```

**`import nmap`**
- Importa la librería `python-nmap` (instalada vía pip).
- `python-nmap` es un **wrapper** (envoltorio) Python sobre la herramienta `nmap` del sistema.
- Internamente, `python-nmap` ejecuta el comando `nmap` como subproceso y parsea su salida XML.

**`import asyncio`**
- Módulo de la librería estándar de Python para programación asíncrona.
- Proporciona el bucle de eventos, corrutinas, futuros y el `run_in_executor` que necesitamos.

**`from sqlalchemy.ext.asyncio import AsyncSession`**
- `AsyncSession` → La versión asíncrona de la sesión de base de datos. Permite hacer consultas SQL con `await` sin bloquear el servidor.

**`from sqlalchemy import select`**
- `select` → Función para construir consultas SQL SELECT de forma programática:
  - `select(Target)` genera `SELECT * FROM targets`.
  - `select(Target).where(Target.id == 5)` genera `SELECT * FROM targets WHERE id = 5`.

**`from app.models.target import Target`**
- El modelo ORM que definimos en `models/target.py`. Lo usamos para consultar y actualizar el target en la base de datos.

---

### Bloque 2 — Función principal asíncrona

```python
async def scan_target(target_id: int, target_address: str, db: AsyncSession) -> None:
```

**`async def`**
- Esta función es una **corrutina asíncrona**. Puede ser pausada y reanudada.
- Es llamada por FastAPI como una tarea en segundo plano (`background_tasks.add_task(...)`).

**`scan_target`**
- El nombre de la función. Descriptivo: "escanear objetivo".

**`target_id: int`**
- El ID numérico del target en la base de datos.
- Anotación de tipo `: int` → Python espera un entero. Si se pasa un string, el tipo checker (mypy) advertirá.
- Lo necesitamos para actualizar el target correcto en la BD cuando el escaneo termine.

**`target_address: str`**
- La dirección IP o dominio a escanear: `"192.168.1.1"`, `"example.com"`, etc.
- Es lo que se le pasa directamente a Nmap.

**`db: AsyncSession`**
- La conexión a la base de datos. La recibimos desde el endpoint de FastAPI.
- Necesitamos la BD para actualizar el `status` y `scan_results` del target.

**`-> None`**
- El tipo de retorno. `None` significa que la función no devuelve ningún valor.
- Sirve para uso documentativo: quien lee la firma de la función sabe inmediatamente que no espere un valor de retorno; la función trabaja por efectos secundarios (modifica la BD).

---

### Bloque 3 — Ejecución del escaneo en background

```python
    try:
        loop = asyncio.get_event_loop()
        scan_data = await loop.run_in_executor(None, _run_nmap_scan, target_address)
```

**`try:`**
- Inicio de un bloque try/except. El código que puede fallar va aquí.

**`loop = asyncio.get_event_loop()`**
- `asyncio.get_event_loop()` → Obtiene el **bucle de eventos** (event loop) activo.
- El event loop es el proceso central de asyncio: gestiona todas las corrutinas, las pausa y las reanuda cuando sus operaciones `await` completan.

**`scan_data = await loop.run_in_executor(None, _run_nmap_scan, target_address)`**
Esta es la línea más técnica e importante del archivo. Desglosemos cada parte:

- `loop.run_in_executor(executor, función, *args)` → Ejecuta `función(*args)` en un pool de hilos (threads).
  - Primer argumento `None` → Usa el `ThreadPoolExecutor` por defecto de asyncio.
  - `_run_nmap_scan` → La función **síncrona** que lanzará Nmap. Se ejecutará en un hilo separado.
  - `target_address` → El argumento que se pasará a `_run_nmap_scan`.
- `await` → "Espera aquí hasta que el hilo termine, pero sin bloquear el event loop".
  - Mientras el hilo de Nmap trabaja (segundos o minutos), el event loop principal atiende otras peticiones HTTP normalmente.
  - Cuando el hilo termina, `await` devuelve el resultado y la corrutina se reanuda.
- `scan_data =` → El resultado del escaneo (un diccionario Python con todos los hosts/puertos encontrados).

---

### Bloque 4 — Guardar resultados exitosos

```python
        result = await db.execute(select(Target).where(Target.id == target_id))
        target = result.scalar_one_or_none()
        if target:
            target.status = "Finalizado"
            target.scan_results = scan_data
            await db.commit()
```

**`await db.execute(select(Target).where(Target.id == target_id))`**
- `select(Target).where(Target.id == target_id)` → Construye la consulta SQL: `SELECT * FROM targets WHERE id = ?`.
- `await db.execute(...)` → Ejecuta la consulta en PostgreSQL de forma asíncrona.
- El `await` es necesario porque la consulta implica I/O de red (enviar la consulta al servidor PostgreSQL y recibir la respuesta).

**`result.scalar_one_or_none()`**
- `scalar_one_or_none()` → Extrae exactamente un objeto del resultado:
  - Si hay exactamente un registro → devuelve el objeto `Target`.
  - Si no hay ninguno → devuelve `None`.
  - Si hay más de uno (no debería ocurrir con primary key) → lanza un error.

**`if target:`**
- Comprobación de seguridad: el target podría haber sido borrado por el usuario mientras el escaneo estaba en curso. Si `target` es `None`, no hacemos nada.

**`target.status = "Finalizado"`**
- Modificamos directamente la propiedad del objeto Python.
- SQLAlchemy detecta automáticamente que el objeto ha cambiado (está "dirty") y lo marcará para actualización en el próximo `commit`.

**`target.scan_results = scan_data`**
- Guardamos el diccionario completo con los resultados de Nmap en el campo JSON.

**`await db.commit()`**
- `commit()` → Confirma la transacción, escribiendo los cambios permanentemente en PostgreSQL.
- Ejecuta el SQL: `UPDATE targets SET status='Finalizado', scan_results='...' WHERE id = ?`.
- Sin `commit()`, los cambios solo existen en memoria y se perderían.

---

### Bloque 5 — Manejo de errores

```python
    except Exception as e:
        try:
            result = await db.execute(select(Target).where(Target.id == target_id))
            target = result.scalar_one_or_none()
            if target:
                target.status = "Error"
                target.scan_results = {"error": str(e)}
                await db.commit()
        except Exception:
            pass
```

**`except Exception as e:`**
- `Exception` → La clase padre de casi todos los errores en Python.
- `as e` → Captura el objeto de error en la variable `e`, que contiene el mensaje y el tipo de error.

¿Qué puede fallar en el `try`?
- El host no existe o no responde (Nmap falla).
- Error de red momentáneo.
- Timeout en el escaneo.
- La base de datos cae durante el escaneo.

**`target.status = "Error"`**
- En caso de fallo, actualizamos el status a "Error" para que el usuario vea en la UI que algo falló.

**`target.scan_results = {"error": str(e)}`**
- `str(e)` → Convierte el objeto de error a string (el mensaje de error legible).
- Guardamos el error como JSON para que el frontend pueda mostrarlo en el modal de resultados.

**`except Exception: pass`**
- El `pass` ignora completamente cualquier error en este bloque de recuperación de errores.
- ¿Por qué? Si el bloque de guardar el error también falla (por ejemplo, la BD está caída), no podemos hacer nada útil. Ignoramos silenciosamente para evitar un crash incontrolado.

---

### Bloque 6 — La función síncrona de Nmap

```python
def _run_nmap_scan(target_address: str) -> dict:
    scanner = nmap.PortScanner()
    scanner.scan(hosts=target_address, arguments="-sV")
```

**`def _run_nmap_scan`**
- `def` (sin `async`) → Esta función es **síncrona**. Bloquea el hilo en el que se ejecuta.
- El underscore inicial `_` es una convención Python que indica que es una función "privada" o de uso interno. No está pensada para ser llamada desde fuera de este módulo.

**`scanner = nmap.PortScanner()`**
- Crea una instancia del escáner Nmap.

**`scanner.scan(hosts=target_address, arguments="-sV")`**
- `hosts=target_address` → El objetivo a escanear (IP o dominio). Puede ser:
  - Una IP: `"192.168.1.1"`
  - Un rango: `"192.168.1.1-254"`
  - Un subred: `"192.168.1.0/24"`
  - Un dominio: `"example.com"`
- `arguments="-sV"` → Los argumentos que se pasan a Nmap.
  - `-sV` → "Service Version detection". Hace que Nmap intente determinar el nombre y versión del servicio en cada puerto abierto.
- **Esta llamada es bloqueante**: el hilo se queda parado aquí hasta que Nmap termina (puede tardar minutos).

---

### Bloque 7 — Procesamiento de resultados

```python
    scan_result = {}
    for host in scanner.all_hosts():
        host_data = {
            "hostname": scanner[host].hostname(),
            "state": scanner[host].state(),
            "protocols": {}
        }
```

**`scan_result = {}`**
- Inicializa un diccionario vacío donde guardaremos todos los datos del escaneo.

**`for host in scanner.all_hosts():`**
- `all_hosts()` → Lista de todas las IPs que respondieron al escaneo.
- Si escaneamos una sola IP, generalmente hay un solo host. Si escaneamos un rango, puede haber muchos.
- `for ... in ...` → Itera sobre cada elemento de la lista, asignándolo a `host`.

**`scanner[host].hostname()`**
- `scanner[host]` → Accede a los datos del host específico.
- `.hostname()` → El nombre de dominio asociado a esa IP (si existe). Ej: `router.local`.

**`scanner[host].state()`**
- `.state()` → El estado del host: `"up"` (activo, respondió) o `"down"` (no responde).

---

```python
        for proto in scanner[host].all_protocols():
            host_data["protocols"][proto] = {}
            for port in scanner[host][proto].keys():
                port_info = scanner[host][proto][port]
                host_data["protocols"][proto][str(port)] = {
                    "state": port_info.get("state"),
                    "name": port_info.get("name"),
                    "product": port_info.get("product"),
                    "version": port_info.get("version"),
                    "extrainfo": port_info.get("extrainfo"),
                }
        scan_result[host] = host_data
```

**`scanner[host].all_protocols()`**
- Devuelve los protocolos escaneados. Generalmente `["tcp"]`, a veces también `["udp"]`.

**`scanner[host][proto].keys()`**
- Los puertos escaneados de ese protocolo: `dict_keys([22, 80, 443, 8080])`.

**`port_info.get("state")`**
- `get("clave")` en vez de `["clave"]` — Diferencia importante:
  - `dict["clave"]` → Si la clave no existe, lanza `KeyError` (crash).
  - `dict.get("clave")` → Si la clave no existe, devuelve `None` (seguro).
- Como `port_info` puede no tener todas las claves para todos los puertos, usar `.get()` previene crashes.
- `"state"` → `"open"`, `"closed"`, o `"filtered"`.
- `"name"` → Nombre del servicio: `"http"`, `"ssh"`, `"mysql"`.
- `"product"` → Software: `"Apache httpd"`, `"OpenSSH"`.
- `"version"` → Versión: `"2.4.51"`, `"8.9"`.
- `"extrainfo"` → Información adicional: `"Ubuntu Linux"`, `"protocol 2.0"`.

**`str(port)`**
- Los puertos son números enteros, pero las claves de un dict JSON deben ser strings. `str(80)` convierte `80` → `"80"`.

**`scan_result[host] = host_data`**
- Añade los datos del host al resultado final, usando la IP como clave.

---

## Ejemplo completo del JSON resultante

Para un escaneo de `192.168.1.1`:

```json
{
  "192.168.1.1": {
    "hostname": "router.local",
    "state": "up",
    "protocols": {
      "tcp": {
        "80": {
          "state": "open",
          "name": "http",
          "product": "lighttpd",
          "version": "1.4.35",
          "extrainfo": ""
        },
        "443": {
          "state": "open",
          "name": "https",
          "product": "lighttpd",
          "version": "1.4.35",
          "extrainfo": ""
        },
        "22": {
          "state": "closed",
          "name": "ssh",
          "product": "",
          "version": "",
          "extrainfo": ""
        }
      }
    }
  }
}
```

Este es exactamente el JSON que se guarda en `target.scan_results` en PostgreSQL, y que el frontend de React parsea para mostrar la tabla de puertos en el modal.

---

## Flujo de Datos

```
FastAPI (targets.py)
    │
    │  background_tasks.add_task(scan_target, id, address, db)
    │
    ▼
scan_target() ─── corre en el event loop
    │
    │  await loop.run_in_executor(None, _run_nmap_scan, address)
    │
    ▼
_run_nmap_scan() ─── corre en un HILO SEPARADO
    │
    │  nmap.PortScanner().scan(hosts=address, arguments="-sV")
    │       │
    │       │  (internamente ejecuta el proceso)
    │       ▼
    │  $ nmap -sV 192.168.1.1
    │
    │  (minutos después...)
    │
    └──→ scan_data = {diccionario con resultados}
    │
    ▼ (de vuelta en scan_target())
Actualiza BD: target.status = "Finalizado"
              target.scan_results = scan_data
              await db.commit()
    │
    ▼
Frontend hace polling cada 5 seg:
    GET /api/v1/targets/ → recibe status="Finalizado"
    → botón "Ver Resultados" aparece
```
