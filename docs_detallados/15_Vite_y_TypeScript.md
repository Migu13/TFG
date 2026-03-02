# Vite + TypeScript + tsconfig.json — Documentación Ultra-Detallada

---

# PARTE 1: Vite — El servidor de desarrollo y bundler

## ¿Qué problema resuelve?

Para entender Vite, hay que entender el problema que había antes.

### El problema con los navegadores y JavaScript moderno

Los navegadores solo entienden HTML, CSS, y JavaScript puro. No entienden:
- TypeScript (`const x: number = 5`)
- JSX (`<Button>Clic</Button>`)
- Importaciones de módulos con alias (`import x from '@/utils'`)
- CSS con procesadores (Tailwind)

Estas cosas hay que **transformarlas** a JavaScript y CSS puro antes de enviárselas al navegador.

### Webpack: la solución anterior (y sus problemas)

**Webpack** fue durante años la herramienta estándar para esta transformación. Al arrancar el servidor de desarrollo, hacía lo siguiente:
1. Leer **todo** el código.
2. Transformar **todo** (TypeScript, JSX, imports...).
3. Generar **un único bundle** JavaScript gigante.
4. Servirlo al navegador.

Problema: en proyectos grandes, pasos 1-3 podían tardar **30-60 segundos** al arrancar. Cada vez que guardabas un archivo, tardaba **varios segundos** en reflejar el cambio.

---

## ¿Qué es Vite y por qué es tan rápido?

**Vite** (del francés "rápido") es una herramienta de desarrollo creada por Evan You (el creador de Vue.js) en 2020. Resuelve el problema de velocidad con un enfoque radicalmente diferente:

### Idea clave: Los navegadores modernos ya entienden módulos ES

Los navegadores modernos (Chrome, Firefox, Safari desde 2018) ya saben importar módulos JavaScript nativamente:

```html
<script type="module" src="/main.js"></script>
```

Y dentro de `main.js`:
```javascript
import { Button } from '/components/button.js'
```

El navegador carga solo lo que necesita, bajo demanda.

### Cómo Vite aprovecha esto

**Al arrancar** (`npm run dev`):
- Vite NO transforma todo el código de golpe.
- Sirve los archivos casi directamente.
- Solo transforma cada archivo **cuando el navegador lo pide**.
- Resultado: el servidor arranca en **<300ms** independientemente del tamaño del proyecto.

**Al guardar un archivo**:
- Webpack recalculaba el bundle entero.
- Vite solo invalida el módulo modificado y lo sirve de nuevo.
- El HMR (Hot Module Replacement) aplica el cambio en el navegador en **<50ms**.
- ¡Tan rápido que no hace falta recargar la página!

**Para producción** (`npm run build`):
- Aquí sí usa Rollup para generar un bundle optimizado.
- Minimiza el código, elimina lo que no se usa.

---

## `vite.config.ts` — Análisis Línea por Línea

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
```

**`import { defineConfig } from 'vite'`**
- `defineConfig` → Función auxiliar de Vite que proporciona autocompletado TypeScript para la configuración. Sin ella, es solo un objeto JS normal.

**`import react from '@vitejs/plugin-react'`**
- El plugin oficial de Vite para React.
- Añade soporte para JSX transform (convierte `<Button />` → `React.createElement(Button, null)`).
- Habilita el HMR específico de React (preserva el estado del componente entre recargas).
- Integra el refresh de React Developer Tools.

**`import path from 'path'`**
- Módulo nativo de Node.js para trabajar con rutas del sistema de archivos.
- Se usa para calcular rutas absolutas en el alias `@/`.

---

```typescript
export default defineConfig({
    plugins: [react()],
```

**`plugins: [react()]`**
- Lista de plugins activos.
- `react()` → Llama al plugin-react para activarlo.
- Los plugins son extensiones de Vite que añaden capacidades (soporte para React, Svelte, Vue...).

---

```typescript
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
```

**`resolve.alias`**
- Define aliases (atajos) de importación.
- `'@': path.resolve(__dirname, './src')` → El símbolo `@` apunta a la carpeta `src/`.
- `path.resolve(__dirname, './src')` → Calcula la ruta absoluta de `src/` (ej: `C:/TFG/frontend/src`).
- `__dirname` → Variable especial de Node.js que contiene la carpeta donde está `vite.config.ts`.

**¿Por qué este alias?**
- Sin alias: `import Button from '../../../components/ui/button'` (depende de cuántos niveles hay).
- Con alias: `import Button from '@/components/ui/button'` (siempre funciona desde cualquier archivo).
- Más legible, y si mueves un archivo a otra carpeta, no tienes que cambiar sus imports.

---

```typescript
    server: {
        host: '0.0.0.0',
        port: 5173,
        watch: {
            usePolling: true,
        },
    },
```

**`server.host: '0.0.0.0'`**
- El servidor de desarrollo escucha en todas las interfaces de red.
- Necesario para que Docker pueda exponer el puerto al exterior.
- Sin esto, solo escucharía en `127.0.0.1` (localhost dentro del contenedor, inaccesible desde el host).

**`server.port: 5173`**
- Puerto fijo para el servidor de desarrollo. El número 5173 es la convención de Vite.

**`server.watch.usePolling: true`**
- **Importante para Docker**.
- Normalmente, Vite detecta cambios de archivos via el sistema de archivos nativo (inotify en Linux). Dentro de Docker + volúmenes montados (el código del host montado en el contenedor), este sistema a veces no funciona correctamente en Windows/Mac.
- `usePolling: true` → Vite revisa activamente los archivos cada cierto tiempo para detectar cambios. Más lento pero más compatible con Docker en Windows.

---

# PARTE 2: TypeScript y `tsconfig.json`

## ¿Por qué TypeScript y no JavaScript puro?

JavaScript fue diseñado en 1995 en 10 días como un lenguaje de scripting simple. No tenía tipos. Esto genera problemas en proyectos grandes:

```javascript
// JavaScript — no hay errores hasta que se ejecuta
function sumar(a, b) {
    return a + b
}

sumar(5, "3")  // Resultado: "53" (concatenación, no suma)
               // JavaScript no avisa del error
```

```typescript
// TypeScript — el error se detecta antes de ejecutar
function sumar(a: number, b: number): number {
    return a + b
}

sumar(5, "3")  // ERROR en el editor: Argument of type 'string' is not assignable to 'number'
```

**Ventajas de TypeScript:**
1. **Detección temprana de errores**: Los errores se encuentran en el editor, no en producción.
2. **Autocompletado inteligente**: El IDE sabe qué métodos y propiedades tiene cada objeto.
3. **Refactoring seguro**: Renombrar una función → TypeScript encuentra todos los usos automáticamente.
4. **Documentación automática**: Los tipos son documentación que el compilador verifica.
5. **Mejor trabajo en equipo**: Contratos claros entre componentes.

---

## `tsconfig.json` — Análisis Línea por Línea

```json
{
    "compilerOptions": {
        "target": "ES2020",
```

**`target: "ES2020"`**
- La versión de JavaScript a la que TypeScript compila el código.
- TypeScript moderno → JavaScript `ES2020` para que los navegadores lo entiendan.
- `ES2020` soporta `async/await`, `Promise`, `optional chaining (?.)`, etc.

---

```json
        "lib": ["ES2020", "DOM", "DOM.Iterable"],
```

**`lib`**
- Las "librerías de tipos" que incluye TypeScript. Sin estas, TypeScript no sabe que `document.getElementById`, `localStorage`, `fetch`, etc. existen.
- `"ES2020"` → Tipos de la API JavaScript estándar (Array, Promise, Set...).
- `"DOM"` → Tipos del navegador (document, window, localStorage, Event...).
- `"DOM.Iterable"` → Permite iterar sobre colecciones del DOM con `for...of`.

---

```json
        "module": "ESNext",
        "moduleResolution": "bundler",
```

**`module: "ESNext"`**
- El sistema de módulos JavaScript a usar.
- `ESNext` → Los módulos modernos de ECMAScript (`import/export`), que Vite entiende nativamente.

**`moduleResolution: "bundler"`**
- Modo de resolución de módulos optimizado para bundlers como Vite.
- Permite importar sin extensión: `import App from './App'` en vez de `'./App.tsx'`.

---

```json
        "noEmit": true,
        "jsx": "react-jsx",
```

**`noEmit: true`**
- TypeScript NO genera archivos JavaScript. Solo hace comprobación de tipos.
- La compilación real la hace Vite. TypeScript solo actúa como "verificador".
- Esto hace el proceso de build más rápido (no hace trabajo duplicado).

**`jsx: "react-jsx"`**
- Modo de transformación de JSX.
- `"react-jsx"` → Usa el nuevo "JSX Transform" de React 17+. No hace falta `import React from 'react'` en cada archivo.

---

```json
        "baseUrl": ".",
        "paths": {
            "@/*": ["./src/*"]
        },
```

**`paths`**
- El alias `@/` para TypeScript (equivalente al de `vite.config.ts`).
- **Deben definirse en ambos lugares**: Vite lo necesita para la resolución en runtime, TypeScript para la verificación de tipos.
- `"@/*": ["./src/*"]` → Cualquier `@/xxx` se resuelve como `./src/xxx`.

---

```json
        "strict": true,
        "noUnusedLocals": true,
        "noUnusedParameters": true,
        "noFallthroughCasesInSwitch": true
```

**`strict: true`**
- Activa el modo estricto de TypeScript. Habilita una batería de comprobaciones adicionales:
  - `strictNullChecks`: No puedes usar `null/undefined` sin comprobarlo primero.
  - `strictFunctionTypes`: Los tipos de los parámetros de funciones se comprueban más rigurosamente.
  - Y varias más.
- Es la configuración **recomendada para proyectos serios**.

**`noUnusedLocals: true`**
- Error si hay variables locales declaradas y no usadas.
- `const x = 5` sin usar `x` → **error de compilación**.
- Previene código muerto (código que existe pero nunca se ejecuta).

**`noUnusedParameters: true`**
- Error si un parámetro de función es declarado pero no usado.

**`noFallthroughCasesInSwitch: true`**
- En un `switch`, cada `case` debe tener `break` o `return` explícito.
- Previene bugs donde el código "cae" al siguiente case por error.

---

# PARTE 3: `package.json` — El Manifiesto del Proyecto Frontend

```json
{
    "name": "vulnerability-manager-frontend",
    "private": true,
    "version": "0.0.0",
    "type": "module",
```

**`"name"`**
- El nombre del paquete npm. No tiene por qué coincidir con el nombre de la carpeta.

**`"private": true`**
- Impide que este paquete se publique accidentalmente en npm (el registro público de paquetes JavaScript).

**`"type": "module"`**
- Todos los archivos `.js` del proyecto usan módulos ES (`import/export`) en vez del sistema CommonJS (`require()`).

---

```json
    "scripts": {
        "dev": "vite --host",
        "build": "tsc && vite build",
        "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0",
        "preview": "vite preview"
    },
```

**`scripts`**
- Comandos abreviados que se ejecutan con `npm run <nombre>`.
- `"dev": "vite --host"` → `npm run dev` arranca el servidor de desarrollo Vite con `--host` (permite acceso desde fuera, necesario para Docker).
- `"build": "tsc && vite build"` → Primero verifica tipos con TypeScript (`tsc`), luego construye el bundle de producción.
- `"lint": "eslint ..."` → Analiza el código con ESLint para detectar problemas de estilo y posibles bugs.
- `"preview": "vite preview"` → Sirve el build de producción localmente para verificarlo antes de desplegar.

---

## Dependencias explicadas

### `dependencies` — Se incluyen en producción

| Paquete | Para qué |
|---|---|
| `react`, `react-dom` | El framework UI y su implementación para navegadores |
| `react-router-dom` | Navegación entre páginas (SPA routing) |
| `axios` | Hacer peticiones HTTP al backend con mejor API que `fetch` |
| `@radix-ui/react-dialog` | El componente Dialog sin estilos, accesible (base de los modales Shadcn) |
| `@radix-ui/react-select` | El componente Select accesible (base del select de tipo en el formulario) |
| `lucide-react` | Librería de iconos SVG como React components |
| `class-variance-authority` | Gestión de variantes CSS (ej: botón primario/secundario/destructivo) |
| `clsx` | Combina class names condicionalmente: `clsx('base', isActive && 'active')` |
| `tailwind-merge` | Combina clases Tailwind eliminando conflictos (ej: `bg-red-500` + `bg-blue-500` → solo la última) |
| `tailwindcss-animate` | Clases de animación para Tailwind (`animate-in`, `fade-in`, `slide-in-from-top`) |

### `devDependencies` — Solo en desarrollo

| Paquete | Para qué |
|---|---|
| `typescript` | El compilador TypeScript |
| `vite` | El servidor de desarrollo y bundler |
| `@vitejs/plugin-react` | Plugin de Vite para React (JSX, HMR) |
| `tailwindcss` | El framework CSS |
| `postcss` | Procesador CSS (necesario para Tailwind) |
| `autoprefixer` | Añade prefijos de navegador automáticamente |
| `eslint` | Detector de problemas en el código JavaScript/TypeScript |
| `@types/react`, `@types/react-dom` | Tipos TypeScript para React (permite autocompletado de APIs de React) |
| `@typescript-eslint/*` | Integración de ESLint con TypeScript |

---

## ¿Por qué `axios` y no `fetch`?

`fetch` es la API nativa del navegador para HTTP. `axios` es una librería externa. ¿Por qué usarla?

| Característica | `fetch` | `axios` |
|---|---|---|
| Parsear JSON | Hay que llamar `.json()` manualmente | Automático |
| Errores HTTP | No lanza error en 4xx/5xx | Lanza error automáticamente |
| Timeout | No tiene por defecto | `timeout: 5000` |
| Interceptores | No tiene | Sí (para añadir el token a todas las peticiones) |
| Cancelación | Manual (AbortController) | Integrado |

En este proyecto, `axios` simplifica el manejo de errores: `err.response?.data?.detail` es accesible directamente porque axios lanza un error en respuestas 4xx/5xx.
