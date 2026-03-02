# frontend/src/components/CreateTargetDialog.tsx + ScanResultsDialog.tsx + main.tsx — Documentación Ultra-Detallada

---

# PARTE 1: `CreateTargetDialog.tsx`

## ¿Qué es esta pieza?

Es el **modal (ventana emergente)** que aparece cuando el usuario hace clic en "+ Nuevo Objetivo". Contiene el formulario para crear un nuevo objetivo de escaneo.

### ¿Qué es un Modal / Dialog?

Un **modal** es una ventana que aparece encima del contenido principal, bloqueando la interacción con el resto hasta que se cierra. Se usa para acciones que requieren datos adicionales sin navegar a otra página.

En este caso: aparece `<Dialog>`, el usuario rellena el formulario, guarda, y el modal desaparece. El Dashboard se actualiza automáticamente.

---

## Props y Comunicación entre Componentes

```tsx
interface CreateTargetDialogProps {
    onTargetCreated: () => void
}
```

**`interface CreateTargetDialogProps`**
- Define las **props** (propiedades) que el componente espera recibir del padre.
- `onTargetCreated: () => void` → Una función que no recibe argumentos y no devuelve nada.
- El padre (Dashboard) pasa `fetchTargets` como esta prop. Cuando se crea un target, el modal llama a `onTargetCreated()` que en Dashboard equivale a `fetchTargets()`, actualizando la tabla.

> **💡 Concepto: Props en React**
> Las **props** son como los argumentos de una función, pero para componentes. Permiten pasar datos de componentes padre a componentes hijo.
>
> ```tsx
> // Padre (Dashboard.tsx)
> <CreateTargetDialog onTargetCreated={fetchTargets} />
>
> // Hijo (CreateTargetDialog.tsx)
> function CreateTargetDialog({ onTargetCreated }: CreateTargetDialogProps) {
>     // onTargetCreated aquí es fetchTargets del Dashboard
> }
> ```
>
> Las props fluyen **de arriba hacia abajo** (padre → hijo). Nunca al revés.
> Para que un hijo "avise" al padre, le pasa el padre una función como prop, y el hijo la llama.

---

## Análisis Línea por Línea

### Bloque 1 — Estado del diálogo y formulario

```tsx
export default function CreateTargetDialog({ onTargetCreated }: CreateTargetDialogProps) {
    const [open, setOpen] = useState(false)
    const [name, setName] = useState('')
    const [targetValue, setTargetValue] = useState('')
    const [type, setType] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
```

**`{ onTargetCreated }: CreateTargetDialogProps`**
- **Destructuring de props**: extrae la prop `onTargetCreated` directamente del objeto de props.
- `: CreateTargetDialogProps` → TypeScript valida que las props tengan la forma correcta.

**`const [open, setOpen] = useState(false)`**
- Controla si el modal está abierto o cerrado.
- `false` → Modal cerrado inicialmente.

**`const [type, setType] = useState<string>('')`**
- `<string>` → Tipo explícito porque `useState('')` podría inferir un tipo muy restrictivo.

---

### Bloque 2 — Función de submit

```tsx
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const token = localStorage.getItem('access_token')
            if (!token) {
                setError('No hay sesión activa')
                return
            }

            await axios.post(
                'http://localhost:8000/api/v1/targets/',
                {
                    name,
                    target_value: targetValue,
                    type,
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                }
            )
```

**El cuerpo JSON**: `{ name, target_value: targetValue, type }`
- `name` → Shorthand: equivale a `name: name`.
- `target_value: targetValue` → La clave del JSON es `target_value` (como espera el backend), pero la variable en React se llama `targetValue` (convención camelCase de JavaScript).
- `type` → El valor del select (`"IP"` o `"DOMAIN"`).

**`'Content-Type': 'application/json'`**
- A diferencia del login, este endpoint SÍ acepta JSON. Le decimos al servidor el formato del cuerpo.

---

```tsx
            setOpen(false)
            resetForm()
            onTargetCreated()
```

**El orden importa:**
1. `setOpen(false)` → Cierra el modal inmediatamente.
2. `resetForm()` → Limpia los campos del formulario.
3. `onTargetCreated()` → Llama a `fetchTargets()` del Dashboard para actualizar la tabla.

---

### Bloque 3 — Funciones de reseteo y apertura

```tsx
    const resetForm = () => {
        setName('')
        setTargetValue('')
        setType('')
        setError('')
    }

    const handleOpenChange = (newOpen: boolean) => {
        setOpen(newOpen)
        if (!newOpen) {
            resetForm()
        }
    }
```

**`resetForm`**
- Limpia todos los campos a sus valores iniciales.
- Se llama después de crear exitosamente (para que el próximo modal esté vacío) y al cerrar el modal.

**`handleOpenChange(newOpen: boolean)`**
- Shadcn's `<Dialog>` llama a `onOpenChange` cuando el usuario intenta cerrar el modal (pulsando Escape, haciendo clic fuera, etc.).
- `if (!newOpen) { resetForm() }` → Si el modal se está **cerrando** (newOpen es false), reseteamos el formulario.
- Sin esto, si el usuario abre el modal, escribe algo, lo cierra sin guardar y lo vuelve a abrir, vería los datos anteriores.

---

### Bloque 4 — El JSX del Dialog

```tsx
    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button>+ Nuevo Objetivo</Button>
            </DialogTrigger>
```

**`open={open}`**
- Prop controlada: el estado de apertura del dialog lo gestiona React, no el DOM.

**`DialogTrigger asChild`**
- `DialogTrigger` normalmente renderiza un botón por defecto.
- `asChild` → "Usa el primer hijo como el trigger en vez de añadir tu propio elemento".
- Así, el `<Button>+ Nuevo Objetivo</Button>` es el que abre el modal al hacer clic, con todos los estilos de Shadcn.

---

```tsx
            <Select
                value={type}
                onValueChange={setType}
                required
                disabled={isLoading}
            >
                <SelectTrigger id="type">
                    <SelectValue placeholder="Selecciona un tipo" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="IP">IP</SelectItem>
                    <SelectItem value="DOMAIN">DOMAIN</SelectItem>
                    <SelectItem value="CIDR">CIDR</SelectItem>
                </SelectContent>
            </Select>
```

**`Select` de Shadcn**
- Un componente de selección accesible y estilizado.
- `value={type}` → Estado controlado.
- `onValueChange={setType}` → Cuando el usuario selecciona una opción, llama a `setType` con el `value` del `SelectItem` seleccionado.

---

```tsx
            <Button type="submit" disabled={isLoading || !type}>
                {isLoading ? 'Guardando...' : 'Guardar'}
            </Button>
```

**`disabled={isLoading || !type}`**
- `||` → O lógico: el botón está deshabilitado si CUALQUIERA de las condiciones es verdadera.
- `!type` → Si no se ha seleccionado tipo (string vacío), el botón está deshabilitado.
- Previene enviar un formulario incompleto.

---

# PARTE 2: `ScanResultsDialog.tsx`

## ¿Qué es esta pieza?

El **modal de resultados del escaneo**. Muestra el JSON de Nmap como una tabla legible con puertos, estados y versiones de servicios.

La pieza más compleja del frontend: tiene que parsear el JSON anidado de Nmap y renderizarlo de forma atractiva.

---

## Las interfaces de datos

```tsx
interface PortInfo {
    state: string
    name: string
    product: string
    version: string
    extrainfo: string
}

interface HostData {
    hostname: string
    state: string
    protocols: Record<string, Record<string, PortInfo>>
}
```

**`protocols: Record<string, Record<string, PortInfo>>`**
- `Record<K, V>` → Un objeto donde las claves son de tipo `K` y los valores de tipo `V`.
- Descompuesto:
  - `Record<string, PortInfo>` → Un objeto donde cada clave es un número de puerto (`"80"`, `"443"`) y el valor es la info de ese puerto.
  - `Record<string, Record<string, PortInfo>>` → Un objeto donde cada clave es un protocolo (`"tcp"`, `"udp"`) y el valor es el mapa de puertos anterior.
- Representa: `{ "tcp": { "80": {...}, "443": {...} }, "udp": { "53": {...} } }`

---

## El Type Guard

```tsx
function isNmapFormat(data: unknown): data is Record<string, HostData> {
    if (typeof data !== 'object' || data === null) return false
    const firstVal = Object.values(data as object)[0]
    return (
        firstVal !== null &&
        typeof firstVal === 'object' &&
        'protocols' in (firstVal as object)
    )
}
```

**`data is Record<string, HostData>`**
- Esto es la **firma de un type guard** en TypeScript.
- Si la función devuelve `true`, TypeScript sabe que dentro del `if (isNmapFormat(data))`, `data` tiene el tipo `Record<string, HostData>`.
- Sin el type guard, TypeScript solo sabe que `data` es `unknown` y nos impide acceder a `.protocols`.

**`typeof data !== 'object' || data === null`**
- `typeof data !== 'object'` → Si no es un objeto (es un número, string, etc.).
- `data === null` → `typeof null === 'object'` en JavaScript (un bug histórico del lenguaje), así que lo comprobamos explícitamente.

**`'protocols' in (firstVal as object)`**
- `in` → Operador que comprueba si una clave existe en un objeto.
- Si el primer valor del objeto tiene la clave `"protocols"`, asumimos que es formato Nmap.

---

## La función de color por estado

```tsx
function getSeverityColor(state: string) {
    if (state === 'open') return 'text-green-700 bg-green-50'
    if (state === 'closed') return 'text-red-700 bg-red-50'
    return 'text-gray-600 bg-gray-50'
}
```

- Devuelve clases de TailwindCSS según el estado del puerto.
- `open` → Verde (activo, hay servicio).
- `closed` → Rojo (cerrado, el host respondió diciendo que no hay servicio).
- `filtered` u otros → Gris (filtrado por firewall, sin respuesta).

---

## El componente NmapResultsView

```tsx
function NmapResultsView({ results }: { results: Record<string, HostData> }) {
    const hosts = Object.entries(results)
```

**`Object.entries(results)`**
- Convierte un objeto en un array de pares `[clave, valor]`.
- `{"192.168.1.1": {...}}` → `[["192.168.1.1", {...}]]`
- Necesario para iterar con `.map()`.

---

```tsx
    {hosts.map(([ip, host]) => {
        const allPorts: Array<{ proto: string; port: string; info: PortInfo }> = []
        for (const [proto, ports] of Object.entries(host.protocols ?? {})) {
            for (const [port, info] of Object.entries(ports)) {
                allPorts.push({ proto, port, info })
            }
        }
```

**`host.protocols ?? {}`**
- `??` → **Nullish coalescing operator**: si `host.protocols` es `null` o `undefined`, usa `{}` (objeto vacío).
- Previene crashes si `protocols` falta en el resultado.

**Doble bucle for...of con destructuring:**
- Primer bucle: itera sobre los protocolos (`"tcp"`, `"udp"`).
- Segundo bucle: itera sobre los puertos de cada protocolo (`"80"`, `"443"`).
- `[proto, ports]` y `[port, info]` → Destructuring de los pares `[key, value]` de `Object.entries()`.
- Resultado: `allPorts` contiene todos los puertos de todos los protocolos en un array plano, fácil de renderizar.

---

## El renderizado condicional del Dialog principal

```tsx
{!scanResults ? (
    <p>No hay resultados disponibles.</p>
) : scanResults.error ? (
    <div className="bg-red-50 ...">Error durante el escaneo</div>
) : isNmapFormat(scanResults) ? (
    <NmapResultsView results={scanResults} />
) : (
    <pre>{JSON.stringify(scanResults, null, 2)}</pre>
)}
```

**4 casos posibles (renderizado condicional encadenado):**
1. `!scanResults` → Sin resultados (Pendiente). Muestra mensaje neutro.
2. `scanResults.error` → El escaneo falló. Muestra el mensaje de error en rojo.
3. `isNmapFormat(scanResults)` → Datos Nmap bien formados. Renderiza `<NmapResultsView />`.
4. Fallback → Datos de formato desconocido. Los muestra como JSON crudo en `<pre>`.

---

# PARTE 3: `main.tsx` — El Punto de Entrada de React

## ¿Qué es esta pieza?

El archivo más pequeño pero más importante del frontend. Es **donde React toma el control de la página HTML**.

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
```

**`import React from 'react'`**
- Importa React. En React 17+ ya no es estrictamente necesario (JSX Transform automático), pero es buena práctica incluirlo.

**`import ReactDOM from 'react-dom/client'`**
- `react-dom` → El "puente" entre React y el DOM del navegador. React es agnóstico de la plataforma (también existe React Native). `react-dom` es la versión específica para navegadores web.
- `.client` → La API moderna de React 18 para renderizado en el cliente.

**`import './index.css'`**
- Importar CSS en JavaScript parece raro, pero Vite lo soporta. Lee el archivo CSS y lo inyecta en la página automáticamente.
- `index.css` contiene las directivas de TailwindCSS (`@tailwind base; @tailwind components; @tailwind utilities`) y estilos CSS variables globales.

---

```tsx
ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
```

**`document.getElementById('root')`**
- Busca en el HTML el elemento `<div id="root">`.
- Este div vacío está en `public/index.html` (el único HTML de la SPA).

**`!` (non-null assertion)**
- TypeScript sabe que `getElementById` puede devolver `null` (si no existe el elemento).
- `!` es una afirmación: "confío en que esto nunca es null".

**`ReactDOM.createRoot(...).render(...)`**
- `createRoot` → Crea el "contenedor raíz" de React 18 con soporte para concurrencia.
- `.render(...)` → Renderiza el componente `<App />` dentro del div.
- Todo el HTML de la aplicación se generará dinámicamente aquí.

**`<React.StrictMode>`**
- Un componente especial de desarrollo (no afecta a producción).
- En modo estricto, React hace cosas útiles para detectar bugs:
  - Llama a las funciones de render dos veces para detectar efectos secundarios inesperados.
  - Detecta usos de APIs obsoletas.
  - Muestra advertencias adicionales en la consola.

---

## El flujo completo desde el HTML hasta la pantalla

```
public/index.html
    <div id="root"></div>    ← El div vacío inicial

main.tsx
    ReactDOM.createRoot(div#root).render(<App />)
        │
        ▼ React genera el HTML

<div id="root">
    <BrowserRouter>          ← App.tsx
        <Routes>
            <Route path="/login">
                <Login />    ← Login.tsx: el formulario
            </Route>
        </Routes>
    </BrowserRouter>
</div>
```
