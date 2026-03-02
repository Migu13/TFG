# frontend/src/App.tsx — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

`App.tsx` es el **componente raíz** de la aplicación React. Es el primero que se monta cuando el usuario abre la aplicación en el navegador. Su responsabilidad es única y esencial: **configurar el sistema de rutas** (navegación entre páginas).

No renderiza ningún contenido visual propio; simplemente define el "mapa" de URLs de la aplicación.

---

## ¿Qué es el Routing en React?

Las aplicaciones web tradicionales (como las de PHP) tienen un servidor que devuelve un HTML diferente para cada URL:
- `GET /login` → El servidor devuelve el HTML de la página de login.
- `GET /dashboard` → El servidor devuelve el HTML del dashboard.

**React es una SPA** (Single Page Application — Aplicación de Una Sola Página):
- El servidor devuelve **siempre el mismo** `index.html`.
- JavaScript intercepta los cambios de URL y **simula** la navegación mostrando y ocultando componentes.
- El usuario percibe la navegación como una página web normal, pero es mucho más rápida porque no recarga la página completa.

**React Router** es la librería estándar para gestionar este sistema de rutas en React.

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
```

**`from 'react-router-dom'`**
- Librería de routing para React en el contexto del DOM del navegador.
- La variante `react-router-native` existe para React Native (apps móviles).
- Se instala con `npm install react-router-dom` y está en el `package.json`.

**`BrowserRouter`**
- El **proveedor de contexto** de React Router. Envuelve toda la aplicación y proporciona la funcionalidad de routing a todos los componentes hijos.
- Internamente, usa la **History API** del navegador (`window.history.pushState`) para cambiar la URL sin recargar la página.

> **💡 Concepto: Context y Providers en React**
> React tiene un sistema llamado **Context** para pasar datos a través del árbol de componentes sin hacer "prop drilling" (pasar datos manualmente de padre a hijo a nieto...).
>
> Un **Provider** es un componente especial que establece un contexto. Todos los componentes dentro del Provider pueden acceder a ese contexto con hooks especiales.
>
> `BrowserRouter` crea el contexto del router. Por eso `useNavigate()` y los demás hooks de React Router funcionan en cualquier componente dentro de `<BrowserRouter>`.

**`Routes`**
- Contenedor que analiza la URL actual y renderiza la primera `Route` cuya `path` coincida.
- Equivale al `switch/case` de la navegación: "si la URL es X, muestra el componente Y".

**`Route`**
- Define una única regla de routing: "para esta `path`, renderiza este `element`".

**`Navigate`**
- Componente especial que, cuando se renderiza, redirige al usuario a otra URL.
- Es el equivalente a hacer clic en un enlace automáticamente.

**`import Login from './pages/Login'`**
- Importa el componente del login page.
- `from './pages/Login'` → Ruta relativa al archivo actual (`App.tsx`). El `./` significa "en el mismo directorio".
- TypeScript/Vite añaden automáticamente la extensión `.tsx` si no se especifica.

---

### Bloque 2 — El componente App

```tsx
function App() {
    return (
        <BrowserRouter>
            <Routes>
```

**`function App()`**
- Componente funcional de React. No usa `export default` aquí; lo veremos abajo.
- No recibe props (sin parámetros). Simplemente devuelve JSX.

**`<BrowserRouter>`**
- Al renderizar `<BrowserRouter>`, establecemos el contexto de React Router.
- Todo lo que esté dentro puede usar `useNavigate`, `useParams`, `<Link>`, etc.
- Es el "cerebro" del sistema de routing.

**`<Routes>`**
- Analiza la URL actual del navegador y busca la `<Route>` correspondiente.
- Solo renderiza **la primera que coincida**.

---

### Bloque 3 — Las rutas

```tsx
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/dashboard" element={<Dashboard />} />
```

**Primera ruta: `path="/" element={<Navigate to="/login" replace />}`**
- `path="/"` → Coincide con la URL raíz de la aplicación (`http://localhost:5173/`).
- `element={<Navigate to="/login" replace />}` → En vez de mostrar un componente de contenido, redirige al usuario a `/login`.
- `replace` → La redirección **reemplaza** la entrada actual en el historial del navegador en vez de añadir una nueva. Sin `replace`, si el usuario pulsa "atrás" en el navegador desde `/login`, volvería a `/` que volvería a redirigirle a `/login` creando un bucle. Con `replace`, el botón "atrás" va a la página anterior correctamente.

**Segunda ruta: `path="/login" element={<Login />}`**
- `path="/login"` → Coincide con `http://localhost:5173/login`.
- `element={<Login />}` → Renderiza el componente `Login`.
- `<Login />` → Instancia del componente. El `/` al final indica que es un componente sin hijos (self-closing).

**Tercera ruta: `path="/dashboard" element={<Dashboard />}`**
- Coincide con `http://localhost:5173/dashboard`.
- Renderiza el componente `Dashboard` (el archivo que hemos documentado antes).

---

### Bloque 4 — Exportación

```tsx
export default App
```

**`export default`**
- Exporta `App` como el export principal del archivo.
- En `main.tsx`, se importa como `import App from './App'` y se renderiza como `<App />`.
- El nombre `App` es solo una convención. Podría exportarse con otro nombre al importar: `import MiAplicacion from './App'`.

---

## ¿Cómo funciona la navegación real?

### Escenario: Usuario abre la aplicación por primera vez

1. Usuario escribe `http://localhost:5173` en el navegador.
2. El navegador pide el archivo al servidor de Vite.
3. Vite devuelve `index.html` que carga `main.tsx`.
4. React renderiza `<App />`.
5. `BrowserRouter` detecta que la URL es `/`.
6. `Routes` busca una Route cuya `path="/"` coincida → encuentra la primera.
7. Renderiza `<Navigate to="/login" replace />`.
8. React Router cambia la URL a `/login` (sin recargar la página).
9. `Routes` ahora evalúa `/login` → encuentra la segunda Route.
10. Renderiza `<Login />`.

### Escenario: Usuario hace login exitoso

1. `Login.tsx` llama a `navigate('/dashboard')`.
2. React Router cambia la URL a `/dashboard`.
3. `Routes` re-evalúa → tercera Route coincide.
4. Desmonta `<Login />` y monta `<Dashboard />`.
5. El componente `Dashboard` arranca, sus `useEffect` se ejecutan, y se cargan los datos.

### Escenario: Usuario intenta ir directamente a `/dashboard` sin login

1. URL: `http://localhost:5173/dashboard`.
2. `Routes` → tercera Route coincide → renderiza `<Dashboard />`.
3. `Dashboard` llama a `fetchTargets()`.
4. `fetchTargets()` llama a `getToken()`.
5. `getToken()` lee `localStorage` → sin token → llama a `navigate('/login')`.
6. El usuario acaba en la página de login sin haber visto el dashboard.

---

## Flujo de Datos

```
Navegador carga http://localhost:5173
        │
        ▼
main.tsx
    ReactDOM.render(<App />)
        │
        ▼
App.tsx
    <BrowserRouter>     ← Activa el sistema de routing
        <Routes>        ← Evalúa la URL actual
            <Route path="/">        → <Navigate to="/login">
            <Route path="/login">   → <Login />
            <Route path="/dashboard">→ <Dashboard />
        </Routes>
    </BrowserRouter>
        │
URL "/"  → redirige a "/login" → renderiza <Login />
URL "/login"                   → renderiza <Login />
URL "/dashboard"               → renderiza <Dashboard />
```

---

## ¿Dónde está `main.tsx`?

`App.tsx` es importado y renderizado por `main.tsx`:

```tsx
import ReactDOM from 'react-dom/client'
import App from './App.tsx'

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
```

- `document.getElementById('root')` → Busca en el `index.html` el elemento `<div id="root">`.
- Este div vacío es el "punto de montaje" donde React insertar todo el HTML de la aplicación.
- `.render(<App />)` → React toma el control de ese div y empieza a renderizar la aplicación.
- `!` → El signo de exclamación es el **non-null assertion operator** de TypeScript. Le dice al compilador "esto nunca será null" (el div siempre existe en el HTML).
