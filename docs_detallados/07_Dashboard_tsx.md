# frontend/src/pages/Dashboard.tsx — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

`Dashboard.tsx` es la **página principal** de la aplicación frontend. Es lo que el usuario ve después de hacer login: la tabla de objetivos, los botones de acciones, y las notificaciones.

### ¿Qué es React?

**React** es una librería de JavaScript (creada por Facebook/Meta en 2013) para construir interfaces de usuario. Su idea revolucionaria es la UI declarativa:

**Sin React (imperativo)**:
```javascript
// "Haz esto, luego esto, luego lo otro..."
const td = document.createElement('td');
td.textContent = target.name;
tr.appendChild(td);
table.appendChild(tr);
```

**Con React (declarativo)**:
```jsx
// "Esto es cómo se ve la UI cuando el estado es X"
return <TableCell>{target.name}</TableCell>
```

React calcula automáticamente qué partes del DOM (la estructura HTML) necesitan actualizarse cuando los datos cambian.

### ¿Qué es TypeScript?

**TypeScript** es JavaScript con un sistema de tipos. Añade anotaciones de tipo que detectan errores antes de ejecutar el código:

```typescript
const nombre: string = "hola"  // OK
const nombre: string = 42      // ERROR en tiempo de compilación
```

`.tsx` es la extensión para archivos TypeScript que contienen JSX (HTML dentro de JavaScript).

### ¿Qué es JSX?

**JSX** es una extensión de sintaxis que permite escribir HTML dentro de JavaScript:

```tsx
function Boton() {
    return <button className="rojo">Clic</button>  // ← Esto es JSX
}
```

El compilador (TypeScript/Babel) convierte el JSX a llamadas JavaScript normales:
```javascript
React.createElement('button', {className: 'rojo'}, 'Clic')
```

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones React y utilidades

```tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
```

**`import { useState, useEffect } from 'react'`**
- `import { ... } from '...'` → Importación con destructuring: extrae elementos específicos de un módulo.
- `useState` → Un **Hook** de React para gestionar estado local del componente.
- `useEffect` → Un **Hook** de React para ejecutar código con efectos secundarios (llamadas a APIs, timers).

> **💡 Concepto: Hooks de React**
> Un **Hook** es una función especial de React que empieza por `use`. Los Hooks permiten que los componentes funcionales (funciones normales de JavaScript) tengan acceso a características de React como el estado y el ciclo de vida.
>
> Reglas de los Hooks:
> 1. Solo se pueden llamar **en el nivel superior** de un componente (nunca dentro de `if`, `for`, etc.).
> 2. Solo se pueden llamar dentro de **componentes React** o **Hooks personalizados**.

**`import { useNavigate } from 'react-router-dom'`**
- `react-router-dom` → Librería para la navegación entre páginas en React.
- `useNavigate` → Hook que devuelve una función para navegar programáticamente. Equivale a hacer clic en un enlace, pero desde el código.

**`import axios from 'axios'`**
- `axios` → Librería para hacer peticiones HTTP desde el navegador.
- Alternativa a `fetch` (nativo del navegador) pero con más funcionalidades: interceptores, manejo de errores más limpio, soporte para cancelación, etc.

---

```tsx
import CreateTargetDialog from '@/components/CreateTargetDialog'
import ScanResultsDialog from '@/components/ScanResultsDialog'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
```

**`@/components/CreateTargetDialog`**
- `@/` → Alias de TypeScript que apunta a la carpeta `src/`. Configurado en `tsconfig.json`.
- Importa el componente del modal de crear nuevo objetivo.

**`import { Button } from '@/components/ui/button'`**
- Importa el componente `Button` de Shadcn UI.

> **💡 Concepto: Shadcn UI**
> **Shadcn UI** es una colección de componentes React de alta calidad, con diseño moderno y accesible. A diferencia de otras librerías de componentes (como Material UI), Shadcn UI copia el código de los componentes directamente a tu proyecto. Esto te da control total sobre el código y el diseño.
> Los componentes están en `src/components/ui/`.

**`Table, TableBody, TableCell, TableHead, TableHeader, TableRow`**
- Los sub-componentes de la tabla de Shadcn. Equivalen a las etiquetas HTML:
  - `Table` → `<table>`
  - `TableHeader` → `<thead>`
  - `TableBody` → `<tbody>`
  - `TableRow` → `<tr>`
  - `TableHead` → `<th>`
  - `TableCell` → `<td>`

---

### Bloque 2 — Interfaces TypeScript

```tsx
interface Target {
    id: number
    name: string
    target_value: string
    type: string
    status: string | null
    scan_results: Record<string, unknown> | null
}
```

**`interface Target { ... }`**
- Define la "forma" del objeto Target que recibiremos del backend.
- TypeScript usará esto para detectar errores: si intentas acceder a `target.email`, TypeScript dirá "el campo `email` no existe en `Target`".

**`status: string | null`**
- `string | null` → Este campo puede ser un string o puede ser `null` (el símbolo `|` significa "o").
- El nuevo objetivo tiene `status: null` si el backend no lo ha inicializado todavía.

**`scan_results: Record<string, unknown> | null`**
- `Record<string, unknown>` → Un objeto donde las claves son strings y los valores pueden ser de cualquier tipo.
- `unknown` → El tipo más seguro de TypeScript cuando no sabemos qué hay. A diferencia de `any`, no nos deja usar el valor sin comprobarlo primero.
- `| null` → Puede ser nulo (antes de escanear, no hay resultados).

---

```tsx
interface Toast {
    id: number
    message: string
    type: 'success' | 'error'
}
```

**`type: 'success' | 'error'`**
- **Tipo unión de literales**: Este campo solo puede tener **exactamente** uno de esos dos valores.
- Si intentas `type: 'warning'`, TypeScript dará un error de compilación.
- Esto garantiza que el código de estilos CSS nunca tenga un tipo inesperado.

---

### Bloque 3 — Estado del componente

```tsx
export default function Dashboard() {
    const [targets, setTargets] = useState<Target[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')
    const [toasts, setToasts] = useState<Toast[]>([])
    const [selectedTarget, setSelectedTarget] = useState<Target | null>(null)
    const [isResultsOpen, setIsResultsOpen] = useState(false)
```

**`export default function Dashboard()`**
- `export default` → Exporta esta función como el export principal del archivo. Permite importarla en otros archivos como `import Dashboard from './pages/Dashboard'`.
- `function Dashboard()` → Componente funcional de React. Una función que devuelve JSX.

**`const [targets, setTargets] = useState<Target[]>([])`**
- `useState<Target[]>([])` → Crea un estado tipado:
  - `<Target[]>` → TypeScript sabe que `targets` es un array de objetos `Target`.
  - `([])` → El valor inicial es un array vacío.
- `const [targets, setTargets]` → **Destructuring de array**. `useState` devuelve un array de dos elementos: el valor actual y la función para cambiarlo.
  - `targets` → El array actual de objetivos.
  - `setTargets` → La función que hay que llamar para actualizar `targets`. Nunca se modifica `targets` directamente.

> **💡 Por qué `const` y no `let`?**
> La variable `targets` en sí (la referencia al array) nunca cambia — siempre apunta al mismo lugar. Lo que cambia es el contenido del array, que React gestiona internamente. Por eso `const` es correcto aquí.

**`const [isLoading, setIsLoading] = useState(true)`**
- `true` → Empieza en `true` porque al cargar la página, estamos esperando datos de la API.
- Cuando llegan los datos, llamamos `setIsLoading(false)`.
- Mientras `isLoading` sea `true`, mostramos "Cargando objetivos...".

---

### Bloque 4 — El polling (auto-actualización)

```tsx
    useEffect(() => {
        const intervalo = setInterval(() => {
            fetchTargets()
        }, 5000)
        return () => clearInterval(intervalo)
    }, [])
```

**`useEffect(() => { ... }, [])`**
- `useEffect` recibe dos argumentos:
  1. Una función a ejecutar (el efecto).
  2. Un array de dependencias.
- `[]` (array vacío) → El efecto se ejecuta **una sola vez**, cuando el componente se monta por primera vez en la pantalla.

**`const intervalo = setInterval(() => { fetchTargets() }, 5000)`**
- `setInterval(callback, ms)` → Función nativa de JavaScript que ejecuta `callback` cada `ms` milisegundos. No es específica de React.
- `5000` → 5000 milisegundos = 5 segundos.
- `intervalo` → El "ID" del temporizador, necesario para poder cancelarlo después.
- Cada 5 segundos se llama a `fetchTargets()`, que consulta el backend y actualiza la tabla si hay cambios.

**`return () => clearInterval(intervalo)`**
- La función que devuelve un `useEffect` se llama **función de limpieza** (cleanup function).
- React la ejecuta cuando el componente se **desmonta** (cuando el usuario navega a otra página).
- `clearInterval(intervalo)` → Cancela el temporizador.
- Sin esto, `fetchTargets()` seguiría llamándose cada 5 segundos aunque no haya nadie viendo el Dashboard, causando llamadas API innecesarias y potenciales errores de memoria.

---

### Bloque 5 — Funciones auxiliares

```tsx
    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        const id = Date.now()
        setToasts(prev => [...prev, { id, message, type }])
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
    }
```

**`(message: string, type: 'success' | 'error' = 'success') =>`**
- Función flecha (arrow function) con dos parámetros.
- `= 'success'` → Valor por defecto para `type`. Si no se pasa, vale `'success'`.

**`const id = Date.now()`**
- `Date.now()` → Número de milisegundos desde el 1 de enero de 1970 (timestamp Unix).
- Único en la práctica: dos toasts no se crearán exactamente en el mismo milisegundo.
- Se usa como identificador único del toast.

**`setToasts(prev => [...prev, { id, message, type }])`**
- Actualiza el estado `toasts`.
- `prev => [...]` → Función que recibe el estado anterior (`prev`) y devuelve el nuevo estado.
- `[...prev, { id, message, type }]` → Copia todos los toasts anteriores (`...prev`) y añade el nuevo al final.
- `{ id, message, type }` → Shorthand de JavaScript: si la clave y la variable tienen el mismo nombre, no hace falta repetir: `{ id: id, message: message, type: type }`.

**`setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)`**
- `setTimeout(callback, ms)` → Ejecuta el callback una vez después de `ms` milisegundos.
- Después de 4 segundos (4000ms), el toast desaparece.
- `prev.filter(t => t.id !== id)` → Filtra el array para eliminar solo el toast con este `id`.

---

### Bloque 6 — Llamadas a la API

```tsx
    const getToken = (): string | null => {
        const token = localStorage.getItem('access_token')
        if (!token) { navigate('/login') }
        return token
    }
```

**`(): string | null`**
- Los paréntesis vacíos indican que la función no recibe parámetros.
- `: string | null` → Tipo de retorno. La función devuelve un string o null.

**`localStorage.getItem('access_token')`**
- `localStorage` → Una API del navegador que permite guardar datos de forma persistente (sobreviven a recargar la página).
- `.getItem('clave')` → Lee el valor almacenado bajo esa clave. Si no existe, devuelve `null`.
- El token JWT se guardó aquí al hacer login exitoso.

**`if (!token) { navigate('/login') }`**
- `!token` → "No hay token" (es `null` o `undefined` o string vacío).
- `navigate('/login')` → Redirige al usuario a la página de login.

---

```tsx
    const fetchTargets = async () => {
        const token = getToken()
        if (!token) return
        try {
            const response = await axios.get('http://localhost:8000/api/v1/targets/', {
                headers: { Authorization: `Bearer ${token}` },
            })
            setTargets(response.data)
            setError('')
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token')
                navigate('/login')
            } else {
                setError('Error al cargar los objetivos')
            }
        } finally {
            setIsLoading(false)
        }
    }
```

**`const fetchTargets = async () => { ... }`**
- Función flecha asíncrona. `async` permite usar `await` dentro.

**`if (!token) return`**
- `return` sin valor en una función `void` termina la ejecución de la función inmediatamente.
- Si no hay token, no hacemos la petición (y `getToken` ya habrá redirigido al login).

**`await axios.get('http://...', { headers: { ... } })`**
- `axios.get(url, config)` → Hace una petición HTTP GET.
- `await` → Pausa la función hasta que llega la respuesta del servidor.
- `headers: { Authorization: \`Bearer ${token}\` }` → Envía el token JWT en la cabecera HTTP estándar para autenticación Bearer Token.

**`setTargets(response.data)`**
- `response.data` → El cuerpo JSON de la respuesta, ya parseado por axios como objeto JavaScript.
- `setTargets(...)` → Actualiza el estado. React re-renderiza el componente con los nuevos datos.

**`err.response?.status === 401`**
- `?.` → **Optional chaining**: si `err.response` es `null` o `undefined`, no lanza un error, simplemente evalúa a `undefined`.
- `401` → Unauthorized. Token inválido o expirado. Borramos el token y redirigimos al login.

**`finally { setIsLoading(false) }`**
- `finally` se ejecuta siempre, independientemente de si hubo error o no.
- Asegura que el spinner de "Cargando..." siempre desaparezca.

---

### Bloque 7 — Renderizado (JSX)

```tsx
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
```

**`return (...)`**
- El componente devuelve JSX: la descripción de lo que se mostrará en pantalla.

**`className="..."`**
- En JSX se usa `className` en vez de `class` (porque `class` es una palabra reservada de JavaScript).
- Las clases son de **TailwindCSS**:
  - `min-h-screen` → `min-height: 100vh` (el div ocupa al menos toda la altura de la pantalla).
  - `bg-gradient-to-br` → Fondo con gradiente que va de arriba-izquierda (`t`) a abajo-derecha (`br`).
  - `from-slate-50 to-slate-100` → Los colores del gradiente (escala de grises muy claros).

---

```tsx
            {targets.map((target, index) => (
                <TableRow key={target.id}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
```

**`targets.map((target, index) => (...))`**
- `Array.map()` → Transforma cada elemento de un array en otra cosa. En React, se usa para renderizar listas: transforma cada objeto `target` en un elemento JSX `<TableRow>`.
- `(target, index)` → Dos parámetros: el elemento actual y su índice en el array (0, 1, 2...).
- `(...)` → Los paréntesis inmediatamente después de `=>` indican que el cuerpo de la función flecha es la expresión entre paréntesis (implicit return). No hay `return` explícito.

**`key={target.id}`**
- React requiere una prop `key` única en cada elemento de una lista.
- Le ayuda a identificar qué elementos cambiaron, se añadieron o eliminaron entre renders, para actualizar el DOM eficientemente.
- `{target.id}` → Valor entre llaves: JavaScript dentro de JSX.

**`{index + 1}`**
- Mostramos el número de fila (1, 2, 3...) en vez del ID real de la BD.
- `index` empieza en 0, por eso `+1`.

---

### Bloque 8 — Lógica de botones de Acciones

```tsx
                    const isScanning = (t: Target) => t.status === 'Escaneando'
                    const isFinished = (t: Target) => t.status === 'Finalizado'
```

**`(t: Target) => t.status === 'Escaneando'`**
- Función flecha que recibe un Target y devuelve `true` o `false`.
- `===` → Igualdad estricta en JavaScript: mismo valor Y mismo tipo. Nunca usar `==` que tiene conversión de tipos y puede dar resultados inesperados.

---

```tsx
                    {isScanning(target) && (
                        <Button size="sm" variant="outline" disabled>
                            Escaneando...
                        </Button>
                    )}
```

**`{condicion && <Componente />}`**
- Patrón de **renderizado condicional** en JSX.
- En JavaScript, `true && expresion` evalúa a `expresion`. `false && expresion` evalúa a `false`.
- React no renderiza `false`, `null`, o `undefined`. Así, si `isScanning(target)` devuelve `false`, no se renderiza nada.

**`disabled`**
- Prop booleana de React. Equivale a `disabled={true}`. Cuando está presente, el botón queda deshabilitado y no es clickable.

**Lógica completa de botones**:
- Si `status === 'Escaneando'` → Botón deshabilitado "Escaneando...".
- Si `status === 'Finalizado'` → Botones "Ver Resultados" + "Re-escanear".
- Si ninguno de los anteriores (`'Pendiente'` o `'Error'`) → Botón "Escanear".

Esta lógica depende **únicamente** de `target.status` que viene del backend en cada polling. No hay estado local que pueda desincronizarse con la realidad del servidor.

---

## Flujo de Datos en el Componente

```
Componente Dashboard monta en pantalla
    │
    ├── useEffect #1 → fetchTargets() inmediato
    │       │
    │       └── axios.get → backend → setTargets([...])
    │                 → React re-renderiza la tabla
    │
    └── useEffect #2 → setInterval(fetchTargets, 5000)
            │
            ├─ cada 5 seg: fetchTargets() → setTargets([...])
            │       Si status cambió → React actualiza el botón automáticamente
            │
            └─ Al navegar a otra página → clearInterval() → para el polling
```
