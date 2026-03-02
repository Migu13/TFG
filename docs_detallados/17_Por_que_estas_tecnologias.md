# Por qué estas tecnologías — Justificación de Decisiones de Diseño

---

## El mapa completo del proyecto

Este documento explica **por qué** se eligió cada tecnología principal, **comparándola con las alternativas** que existen. Es el documento de "defensa de decisiones", perfecto para el tribunal del TFG.

---

## Arquitectura General: ¿Por qué separar en 3 capas?

El proyecto sigue una **arquitectura de tres capas separadas**:

```
[Frontend React]  →  HTTP/JSON  →  [Backend FastAPI]  →  SQL  →  [PostgreSQL]
```

### Alternativa rechazada: Todo en uno (monolito)

Se podría haber hecho con Django (que incluye frontend, backend y ORM todo junto). ¿Por qué no?

**Ventajas de la separación:**
1. **Responsabilidad única**: Cada capa hace una cosa y la hace bien.
2. **Escalabilidad independiente**: Si hay mucho tráfico de API, amplías solo el backend. Si hay muchos usuarios, amplías solo el frontend (CDN).
3. **Tecnologías especializadas**: Puedes usar el mejor lenguaje para cada tarea (Python para procesamiento de red, JavaScript para UI).
4. **Despliegue independiente**: Puedes actualizar el frontend sin tocar el backend.
5. **Preparación profesional**: Es la arquitectura estándar en la industria.

---

## ¿Por qué Docker?

### La alternativa: Instalar todo directamente en el ordenador

```bash
# Sin Docker (doloroso)
> Instala Python 3.11 (pero tu ordenador tiene 3.9 para otro proyecto)
> Instala nmap (diferentes comandos en Windows, Mac y Linux)
> Instala PostgreSQL 15 (conflicto con PostgreSQL 12 que ya tenías)
> Configura las variables de entorno en tu sistema
> Reza para que en el servidor de producción las versiones coincidan
```

```bash
# Con Docker (simple)
docker compose up
# ← Todo funciona igual en cualquier ordenador
```

**Docker resuelve el problema de "en mi máquina funciona"** (el chiste favorito de los developers).

### ¿Por qué Docker Compose y no Kubernetes?

**Kubernetes** es el orquestador de contenedores estándar para producción a gran escala (miles de contenedores). Es extremadamente potente y extremadamente complejo.

**Docker Compose** es perfecto para:
- Desarrollo local.
- Proyectos pequeños/medianos en producción.
- Un TFG que necesita orquestar 3 servicios.

Kubernetes sería "matar moscas a cañonazos" para este proyecto.

---

## ¿Por qué Python para el backend?

### Alternativas consideradas

| Lenguaje | Ventajas | Por qué no |
|---|---|---|
| **JavaScript/Node.js** | Mismo lenguaje en frontend y backend | Python tiene mejor ecosistema para ciberseguridad y redes |
| **Java/Spring** | Muy robusto, empresarial | Excesivamente verboso, lento de desarrollar, pesado para TFG |
| **Go** | Muy rápido, eficiente | Ecosistema de seguridad menos maduro, curva de aprendizaje alta |
| **C++** | Máximo rendimiento | Totalmente inadecuado para APIs web |
| **Python + FastAPI** | ✅ Ecosistema de seguridad excelente (Nmap, Scapy), rápido de desarrollar, async nativo | — |

**Python es el lenguaje de facto en ciberseguridad.** Nmap tiene bindings Python oficiales. La comunidad de seguridad informática usa Python para prácticamente todo (scripts de pentesting, análisis de malware, etc.).

---

## ¿Por qué PostgreSQL y no SQLite o MySQL?

| Base de Datos | Para qué es bueno | Por qué no en este proyecto |
|---|---|---|
| **SQLite** | Aplicaciones simples, prototipado, apps de escritorio | No soporta múltiples conexiones concurrentes bien, no escala |
| **MySQL** | Aplicaciones web tradicionales | PostgreSQL tiene mejor soporte JSON nativo, mejor conformidad con estándares SQL |
| **MongoDB** | Datos sin esquema, documentos | Nuestros datos son relacionales (users → targets), SQL es más apropiado |
| **PostgreSQL** | ✅ Todo | — |

**¿Por qué PostgreSQL específicamente?**
1. **JSON nativo**: El campo `scan_results` almacena JSON. PostgreSQL tiene el tipo `jsonb` que permite hacer queries dentro del JSON (`WHERE scan_results->'tcp'->>'80' = 'open'`).
2. **Transacciones ACID**: Garantías de que los datos son consistentes incluso si algo falla a medias.
3. **Estándar de la industria**: Es la BD open source más avanzada. Usada por el equipo de Instagram, Spotify, y prácticamente todos los grandes.
4. **Excelente soporte asyncpg**: El driver asyncpg es uno de los más rápidos disponibles.

---

## ¿Por qué React para el frontend?

### El panorama en 2024

```
Opciones de frameworks frontend:
├── React (Meta/Facebook) ─────────── 42% del mercado
├── Vue.js (Evan You) ─────────────── 18% del mercado
├── Angular (Google) ──────────────── 20% del mercado
├── Svelte ────────────────────────── 7% del mercado
└── Otros
```

### ¿Por qué React?

1. **Ecosistema más grande**: Más librerías, más respuestas en Stack Overflow, más ejemplos.
2. **Mercado laboral**: El más demandado en ofertas de trabajo.
3. **Hooks modernos**: El modelo de programación con `useState`, `useEffect` es elegante y poderoso.
4. **Shadcn UI**: La mejor librería de componentes disponible exige React.
5. **Refuerza TypeScript**: El ecosistema React TypeScript es maduro y bien tipado.

**¿Por qué no Vue.js?**
Vue es excelente, pero tiene menor cuota de mercado en España y Europa que React. Para un TFG con foco en empleabilidad, React es la mejor opción.

**¿Por qué no Angular?**
Angular es excelente para proyectos empresariales grandes con equipos grandes. Para un TFG de una persona, su complejidad (decoradores, módulos, inyección de dependencias propia...) es excesiva.

---

## ¿Por qué Shadcn UI y no Material UI o Ant Design?

| Librería | Modelo | Personalización | Tamaño | Copiar-pegar |
|---|---|---|---|---|
| Material UI | npm package | Difícil (theming complejo) | Grande | No |
| Ant Design | npm package | Difícil | Muy grande | No |
| Chakra UI | npm package | Media | Media | No |
| **Shadcn UI** | **Copiar código** | **Total** | **Solo lo que usas** | **Sí** |

**Shadcn UI es revolucionario porque no es una librería, es una colección de recetas.**

En vez de `npm install shadcn-ui` (un paquete externo), ejecutas:
```bash
npx shadcn-ui@latest add button
```
Y el código del botón aparece EN TU PROYECTO en `src/components/ui/button.tsx`.

Ventajas:
- El código es tuyo. Lo puedes modificar sin restricciones.
- Solo instalas lo que usas (no 200 componentes).
- Funciona sobre Radix UI (accesibilidad) + Tailwind (estilos).
- Diseño moderno y limpio por defecto.

---

## ¿Por qué Radix UI bajo Shadcn?

**Radix UI** es la capa de comportamiento sin estilos de Shadcn:
- Los dialogs (modales) de Radix gestionan: foco del teclado, escape para cerrar, aria-labels para lectores de pantalla, scroll lock, etc.
- Todo esto es muy difícil de implementar correctamente desde cero.
- Shadcn usa Radix para el comportamiento y Tailwind para los estilos.

---

## ¿Por qué Vite y no Create React App?

**Create React App (CRA)** fue durante años la forma oficial de crear proyectos React. Está basado en Webpack.

En 2024, CRA está prácticamente abandonado. Los propios maintainers de React recomiendan Vite.

| | CRA (Webpack) | Vite |
|---|---|---|
| **Arranque del servidor de dev** | 30-60 segundos | < 300ms |
| **HMR (hot reload)** | 2-5 segundos | < 50ms |
| **Build de producción** | Lento | Rápido (usa esbuild) |
| **Mantenido activamente** | No | Sí |
| **Configuración** | Complicada (eject) | Simple y extensible |

---

## ¿Por qué Alembic para migraciones y no gestión manual?

**Sin Alembic** (gestión manual de la BD):
```
Semana 1: Crear tabla targets con 5 columnas
Semana 3: Añadir columna scan_results manualmente en producción
Semana 5: Añadir columna priority - ¿qué versión del esquema tiene cada servidor?
Semana 8: Revertir un cambio - ¿cómo? ¿Recuerdas el SQL exacto?
```

**Con Alembic:**
```bash
alembic upgrade head    # Aplica todos los cambios pendientes
alembic downgrade -1    # Revierte el último cambio
alembic history         # Ve todos los cambios históricos
```

Alembic mantiene una tabla `alembic_version` en la BD que registra qué migraciones se han aplicado. Nunca hay duda del estado del esquema.

---

## ¿Por qué JWT y no sesiones de servidor?

### Sesiones tradicionales (stateful)

```
Usuario hace login  →  Servidor crea sesión en Redis/BD  →  Devuelve cookie con session_id
Próxima petición    →  Servidor busca session_id en Redis →  Recupera datos del usuario
```

- **Problema**: El servidor necesita almacenamiento para las sesiones. Si escalayas a 10 servidores, todos necesitan acceder al mismo Redis.

### JWT (stateless)

```
Usuario hace login  →  Servidor firma JWT con SECRET_KEY  →  Devuelve el token
Próxima petición    →  Servidor verifica la firma            →  Extrae datos del token (sin BD)
```

- **Ventaja**: El servidor no almacena nada. Cualquier instancia del servidor puede verificar cualquier token.
- **Ideal para APIs REST**: Las APIs REST son stateless por definición.

---

## Decisiones de seguridad

| Decisión | Por qué |
|---|---|
| bcrypt para contraseñas | Algoritmo estándar, lento intencionalmente, salt automático |
| JWT con expiración | Los tokens caducan, reduciendo el riesgo si son robados |
| CORS configurado | Reduce el riesgo de ataques CSRF (Cross-Site Request Forgery) |
| Mensajes de error genéricos | "Email o contraseña incorrectos" no revela si el email existe |
| Endpoint DELETE requiere auth | No se puede borrar un target sin estar autenticado |
| Schemas Pydantic | Toda entrada es validada antes de llegar a la base de datos |
| Variables de entorno para secretos | Las contraseñas nunca aparecen en el código fuente |
