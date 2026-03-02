# Componentes Shadcn UI — `src/components/ui/` — Documentación Ultra-Detallada

---

## ¿Qué es esta carpeta?

La carpeta `src/components/ui/` contiene los **componentes base de la interfaz**: Button, Card, Dialog, Input, Label, Select, y Table. Son el "kit de construcción" visual de toda la aplicación.

---

## ¿Qué es Shadcn UI? (Recordatorio)

No es una librería externa. Son archivos de código que viven **directamente en tu proyecto**. Los generó el comando:

```bash
npx shadcn-ui@latest add button dialog select table card input label
```

Esto colocó el código de cada componente en tu carpeta `ui/`. Puedes modificarlos libremente.

---

## Patrón común: `React.forwardRef`

Todos los componentes de esta carpeta usan este patrón:

```tsx
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = "default", ...props }, ref) => {
        return <button ref={ref} {...props} />
    }
)
Button.displayName = "Button"
```

**¿Qué es `forwardRef`?**
- Normalmente, los componentes React **no pueden** pasar una `ref` a su elemento DOM interno.
- `ref` es una forma de acceder al DOM directamente (ej: enfocar un input programáticamente, medir el tamaño de un elemento).
- `forwardRef` envuelve el componente y le permite **pasar la `ref` al elemento DOM real** que renderiza.

¿Por qué es importante? Algunos sistemas (Radix UI, librerías de animación) necesitan acceso directo al nodo DOM del componente. Sin `forwardRef`, sería imposible.

**`Button.displayName = "Button"`**
- Le asigna un nombre al componente para que aparezca legiblemente en las DevTools de React.
- Sin esto, los componentes creados con `forwardRef` aparecerían como "ForwardRef" en vez de "Button".

---

## `button.tsx` — El componente más usado

```tsx
export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
    size?: "default" | "sm" | "lg" | "icon"
}
```

**`extends React.ButtonHTMLAttributes<HTMLButtonElement>`**
- El interface de props hereda TODOS los atributos HTML nativos del `<button>`.
- `onClick`, `disabled`, `type`, `form`, `name`... todos funcionan automáticamente.
- Solo necesitamos añadir las props nuevas que NO existen en HTML: `variant` y `size`.
- Sin `extends`, habría que declarar cada attr HTML que quisieramos soportar.

**`variant?:`** (con `?`)
- La prop es **opcional** → Si no la pasas, usa el valor por defecto `"default"`.

---

```tsx
const baseStyles = "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
```

**Clases base que todos los botones tienen:**
| Clase | Efecto |
|---|---|
| `inline-flex items-center justify-center` | Alinea el contenido del botón (icono + texto) |
| `whitespace-nowrap` | El texto no se parte en varias líneas |
| `rounded-md` | Esquinas redondeadas |
| `text-sm font-medium` | Texto pequeño y semibold |
| `transition-colors` | Cambio de color suave al hover |
| `focus-visible:ring-2` | Anillo de foco accesible (para navegación por teclado) |
| `disabled:pointer-events-none` | Cursor normal cuando está deshabilitado |
| `disabled:opacity-50` | 50% opacidad cuando está deshabilitado |

---

```tsx
const variantStyles = {
    default: "bg-primary text-primary-foreground hover:bg-primary/90",
    destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
    outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
    ghost: "hover:bg-accent hover:text-accent-foreground",
    link: "text-primary underline-offset-4 hover:underline",
}
```

**`hover:bg-primary/90`**
- `/90` → 90% de opacidad del color. Tailwind permite modificar la opacidad de cualquier color.
- Efecto: al pasar el ratón, el botón se oscurece ligeramente (visual feedback).

**`variant="destructive"`** → Se usa en el botón "Eliminar" del Dashboard.
**`variant="outline"`** → Se usa en el botón "Cancelar" de los diálogos.
**`variant="ghost"`** → Botón sin fondo, solo con hover.

---

```tsx
return (
    <button
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        ref={ref}
        {...props}
    />
)
```

**`cn(...)` — la función de composición de clases**
- `cn` viene de `@/lib/utils` y combina `clsx` + `tailwind-merge`.
- **`clsx`**: combina strings de clases condicionalmente.
- **`tailwind-merge`**: resuelve conflictos de clases Tailwind.

**¿Por qué tailwind-merge?**
- Si alguien usa `<Button className="bg-red-500">`, quiere sobreescribir el color.
- Sin tailwind-merge: `bg-primary bg-red-500` → Las dos clases están presentes, pero el orden del CSS puede hacer que una pise a la otra de forma impredecible.
- Con tailwind-merge: detecta que `bg-red-500` y `bg-primary` son del mismo grupo y solo mantiene la última (la del usuario).

**`{...props}`**
- Spread de todas las props restantes al `<button>` nativo.
- Si el padre pasa `onClick={handleClick}`, `disabled={true}`, etc., llegan al HTML real.

---

## `table.tsx` — La tabla de targets del Dashboard

Este archivo exporta múltiples sub-componentes que juntos forman una tabla HTML semántica:

```tsx
Table        → <table> envuelto en <div> con overflow-auto
TableHeader  → <thead>
TableBody    → <tbody>
TableRow     → <tr> con hover y border
TableHead    → <th> (encabezado de columna)
TableCell    → <td> (celda de datos)
TableFooter  → <tfoot>
TableCaption → <caption>
```

**¿Por qué no usar `<table>` directamente?**
1. **Estilos consistentes**: Todos los `th`, `td` tienen el mismo padding, tipografía...
2. **Hover en filas**: `hover:bg-muted/50` en `TableRow` añade el efecto hover automáticamente.
3. **Overflow responsive**: El wrapper `<div className="overflow-auto">` hace que la tabla sea scrollable en móvil sin romper el layout.

**`[&_tr]:border-b`** (selector arbitrario de Tailwind)
- `[&_tr]:border-b` → Sintaxis especial de Tailwind para selectores CSS arbitrarios.
- `&` → El elemento actual (`thead`).
- `_tr` → Cualquier `tr` descendiente.
- Equivale a CSS: `thead tr { border-bottom: 1px solid ... }`.

---

## El archivo `@/lib/utils.ts`

Todos los componentes importan `cn` de `@/lib/utils`. Este archivo (generado por Shadcn) tiene:

```typescript
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
```

**`...inputs: ClassValue[]`**
- `...inputs` → Rest params: acepta cualquier número de argumentos.
- `ClassValue` → Tipo de clsx: string, array, objeto, undefined, null...

**`clsx(inputs)`**
- Primero filtra valores falsy (undefined, false, null) y concatena los strings.
- `clsx('base', isActive && 'active', null)` → `"base active"` (sin "null").

**`twMerge(...)`**
- Luego resuelve conflictos de Tailwind.
- `twMerge('bg-red-500 bg-blue-500')` → `"bg-blue-500"` (gana el último).

---

## Resumen de todos los componentes UI

| Componente | HTML generado | Dónde se usa en el proyecto |
|---|---|---|
| `Button` | `<button>` | En toda la app: login, dashboard, diálogos |
| `Card` | `<div>` semántico | La tarjeta del formulario de Login |
| `Dialog` | `<div role="dialog">` + overlay | CreateTargetDialog, ScanResultsDialog |
| `Input` | `<input>` estilizado | Formularios de login y nuevo target |
| `Label` | `<label>` accesible | Etiquetas de todos los campos |
| `Select` | Componente custom accesible | Selector de tipo (IP/DOMAIN/CIDR) |
| `Table` | `<table>` + sub-componentes | Tabla de targets en el Dashboard |
