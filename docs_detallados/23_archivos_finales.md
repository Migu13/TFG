# Archivos Restantes del Proyecto — Documentación Ultra-Detallada

Este documento cubre los últimos archivos del proyecto que no tenían documentación propia.

---

# PARTE 1: `models/scan.py` + `models/vulnerability.py` — El Modelo Completo de Datos

## La arquitectura original vs la implementada

Estos dos modelos revelan la **visión completa** del proyecto de gestión de vulnerabilidades:

```
Usuario
  │
  └──► Target (objetivo: IP o dominio)
            │
            └──► Scan (escaneo de ese target, con timestamp)
                      │
                      └──► Vulnerability (cada vulnerabilidad encontrada en el escaneo)
                                │
                                ├── title: "Servidor SSH con versión antigua"
                                ├── severity: CRITICAL / HIGH / MEDIUM / LOW
                                ├── cve_id: "CVE-2023-12345" (identificador estándar)
                                └── description: "Descripción detallada..."
```

Esta es la arquitectura que **ya está en la base de datos** (gracias a las migraciones de Alembic). Los modelos Python existen aunque en la versión actual del proyecto los resultados se guardan directamente como JSON en `Target.scan_results` por simplicidad.

---

## `models/scan.py` — Análisis Línea por Línea

```python
class ScanStatus(str, enum.Enum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
```

**`class ScanStatus(str, enum.Enum)`**
- Hereda de dos clases: `str` y `enum.Enum`.
- Heredar de `str` hace que cada valor del enum sea también un string.
- Esto permite hacer `ScanStatus.PENDING == "PENDING"` → `True`.
- Sin `str`, el valor sería el objeto enum, no comparable directamente con strings.
- Es el mismo patrón que `TargetType` y `UserRole` en los otros modelos.

**Los 4 estados posibles:**
| Estado | Significado |
|---|---|
| `PENDING` | El escaneo está encolado, aún no ha empezado |
| `RUNNING` | El proceso nmap está ejecutándose ahora mismo |
| `COMPLETED` | El escaneo terminó con éxito |
| `FAILED` | El escaneo falló (timeout, host inaccesible, error de nmap) |

---

```python
class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    target_id: Mapped[int] = mapped_column(Integer, ForeignKey("targets.id"), nullable=False)
    status: Mapped[ScanStatus] = mapped_column(Enum(ScanStatus), default=ScanStatus.PENDING, nullable=False)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
```

**`ForeignKey("targets.id")`**
- Clave foránea: cada escaneo pertenece a un target.
- PostgreSQL garantiza que no puedes tener un `Scan` con `target_id=999` si no existe ningún `Target` con `id=999`.
- Si el Target se borra, los Scans asociados también se borran (gracias a `cascade` en el lado Target).

**`server_default=func.now()`**
- `func.now()` → Representa la función SQL `now()`.
- La fecha de creación la pone el servidor de BD en el momento del INSERT.
- Ventaja vs Python: si el servidor de app y el servidor de BD tienen relojes ligeramente desfasados, la hora siempre es la de la BD.

---

```python
    target: Mapped["Target"] = relationship("Target", back_populates="scans")
    vulnerabilities: Mapped[list["Vulnerability"]] = relationship(
        "Vulnerability",
        back_populates="scan",
        cascade="all, delete-orphan"
    )
```

**`cascade="all, delete-orphan"`**
- Cuando se borra un `Scan`, también se borran automáticamente todas sus `Vulnerability`.
- `delete-orphan` → También borra Vulnerabilities "huérfanas" (sin Scan asociado).
- Sin esto: borrar un Scan violaría la constraint de FK de la tabla Vulnerabilities.

---

## `models/vulnerability.py` — Análisis Línea por Línea

```python
class Severity(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"
```

**El estándar de severidad de vulnerabilidades**
- Esta escala de severidad está basada en el **CVSS (Common Vulnerability Scoring System)**, el estándar de la industria de ciberseguridad.
- `CRITICAL` → Score 9.0-10.0: Vulnerabilidades explotables remotamente sin autenticación.
- `HIGH` → Score 7.0-8.9: Vulnerabilidades graves pero con algún requisito previo.
- `MEDIUM` → Score 4.0-6.9: Impacto limitado o requiere condiciones específicas.
- `LOW` → Score 0.1-3.9: Impacto mínimo, difícil de explotar.

---

```python
class Vulnerability(Base):
    __tablename__ = "vulnerabilities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    scan_id: Mapped[int] = mapped_column(Integer, ForeignKey("scans.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    severity: Mapped[Severity] = mapped_column(Enum(Severity), nullable=False)
    cve_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
```

**`cve_id`** — el campo más importante de ciberseguridad
- CVE = **Common Vulnerabilities and Exposures**. Es el registro mundial de vulnerabilidades.
- Cada vulnerabilidad pública tiene un identificador único: `CVE-YYYY-NÚMERO`.
- Ejemplos reales:
  - `CVE-2021-44228` → Log4Shell (vulnerabilidad crítica en Log4j).
  - `CVE-2014-0160` → Heartbleed (fallo en OpenSSL).
- `nullable=True` → No toda vulnerabilidad tiene CVE (las vulnerabilidades de configuración o las muy nuevas pueden no tenerlo).
- `index=True` → Se crea un índice para buscar por CVE ID rápidamente.

**`description: Mapped[str | None] = mapped_column(Text, ...)`**
- `Text` vs `String(500)`: `Text` en PostgreSQL no tiene límite de tamaño (hasta 1GB). `String` es `VARCHAR` con límite.
- Las descripciones de vulnerabilidades pueden ser largas.

---

# PARTE 2: `frontend/src/lib/utils.ts`

```typescript
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
```

## ¿Qué es este archivo?

Es el helper más usado de todo el frontend. Todos los componentes Shadcn lo importan.

**`import { type ClassValue, clsx } from "clsx"`**
- `type ClassValue` → Import solo del **tipo** TypeScript (no del valor). TypeScript lo borra en compilación.
- `ClassValue` = `string | number | boolean | null | undefined | ClassArray | ClassDictionary` — cualquier cosa que `clsx` pueda procesar.

**`export function cn(...inputs: ClassValue[])`**
- `cn` = **C**lass **N**ames (nombre corto, común en la comunidad React).
- `...inputs` → Rest parameters: acepta 1, 2, 5, o 100 argumentos.

**Flujo interno:**
```
cn('base', isActive && 'active', undefined, 'bg-red-500', props.className)
            │
            ▼ clsx()
         'base active bg-red-500 extra-class'
            │
            ▼ twMerge()
         'base active bg-red-500 extra-class'  (resolviendo conflictos de Tailwind)
```

---

# PARTE 3: `vite-env.d.ts`

```typescript
/// <reference types="vite/client" />
```

**Una sola línea, pero importante.**

**`/// <reference types="vite/client" />`**
- Directiva de "triple slash" de TypeScript.
- Le dice al compilador: "incluye las definiciones de tipos de `vite/client` en este proyecto".
- `vite/client` incluye tipos para:
  - `import.meta.env.VITE_API_URL` — Variables de entorno de Vite solo existen en tiempo de ejecución, TypeScript no las conoce sin esta referencia.
  - `import.meta.hot` — La API de Hot Module Replacement.
  - Importaciones especiales de Vite: `import url from './logo.svg?url'`, `import raw from './data.txt?raw'`.
- Sin este archivo: TypeScript daría error en `import.meta.env.VITE_*`.

---

# PARTE 4: `README.md` — La portada del proyecto

El `README.md` es el primer archivo que ve cualquier persona que accede al repositorio de Git. Por convención universal, los proyectos de software siempre incluyen un README en la raíz.

**Contenido del README de este proyecto:**
- Stack tecnológico (FastAPI, PostgreSQL, React, TypeScript, Vite).
- Requisitos previos (Docker + Docker Compose).
- Comandos de instalación y uso.
- Estructura de carpetas del proyecto.
- Variables de entorno necesarias.

---

# PARTE 5: `.gitignore` — Qué excluye Git

Git rastrea todos los archivos de un proyecto. Pero hay archivos que **nunca deben ir a Git**:

```gitignore
# Python — archivos compilados y entornos virtuales
__pycache__/
*.py[cod]
venv/

# Node — la carpeta de dependencias (miles de archivos)
node_modules/

# Variables de entorno (CONTIENEN SECRETOS)
.env
.env.local

# Editores — configuración personal del IDE
.vscode/
.idea/

# Sistema operativo
.DS_Store     ← archivos ocultos de macOS
Thumbs.db     ← archivos de caché de miniaturas de Windows

# Base de datos locales
*.sqlite
```

**¿Por qué `node_modules/` en Git sería un problema?**
- La carpeta `node_modules/` puede tener 300MB+ con 50.000+ archivos.
- Se regenera desde cero con `npm install` usando `package.json` + `package-lock.json`.
- Subir `node_modules` a Git haría el repositorio enorme e inutilizable.

---

# PARTE 6: Los `__init__.py` vacíos

En toda la carpeta `backend/app/` hay archivos `__init__.py` en cada subcarpeta:

```
backend/app/__init__.py
backend/app/api/__init__.py
backend/app/api/routes/__init__.py
backend/app/models/__init__.py
backend/app/schemas/__init__.py
backend/app/services/__init__.py
backend/app/database/__init__.py
backend/app/core/__init__.py
```

**¿Para qué sirven si están vacíos?**
- En Python 3, una carpeta con `__init__.py` es un **paquete** (package).
- Permite hacer `from app.models.user import User` en vez de tener que añadir la carpeta al path manualmente.
- Sin `__init__.py`: Python no reconoce `models/` como un paquete → `ImportError`.
- Pueden estar vacíos o contener código de inicialización.

El archivo `backend/app/models/__init__.py` **no está vacío** — importa todos los modelos:
```python
from app.models.base import Base
from app.models.user import User
from app.models.target import Target
from app.models.scan import Scan
from app.models.vulnerability import Vulnerability
```
Esto garantiza que Alembic ve todos los modelos cuando importa `Base`.
