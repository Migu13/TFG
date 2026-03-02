# frontend/src/pages/Login.tsx — Documentación Ultra-Detallada

---

## ¿Qué es esta pieza?

`Login.tsx` es la **página de inicio de sesión**. Es la primera pantalla que ve el usuario. Su responsabilidad es:

1. Mostrar un formulario con campos de email y contraseña.
2. Enviar las credenciales al backend.
3. Si el login es exitoso, guardar el token JWT y redirigir al Dashboard.
4. Si falla, mostrar el mensaje de error.

---

## ¿Qué es un Formulario Controlado en React?

En HTML normal, el formulario gestiona sus propios datos internamente. En React, los datos del formulario viven en el **estado** del componente. El componente "controla" el formulario.

```
Usuario escribe "a"  →  onChange dispara  →  setEmail("a")  →  React re-renderiza con value="a"
Usuario escribe "b"  →  onChange dispara  →  setEmail("ab") →  React re-renderiza con value="ab"
```

El campo siempre muestra exactamente lo que dice el estado. Esto nos permite:
- Validar el input en tiempo real.
- Hacer transformaciones (ej: convertir a minúsculas).
- Deshabilitar el botón si los campos están vacíos.

---

## Análisis Línea por Línea

### Bloque 1 — Importaciones

```tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
```

**Componentes Shadcn importados:**
- `Card, CardContent, CardDescription, CardHeader, CardTitle` → La tarjeta blanca centrada que contiene el formulario.
- `Input` → Campo de texto estilizado.
- `Label` → Etiqueta de campo de formulario accesible (conectada al input con `htmlFor`).
- `Button` → Botón con estilos y estados gestionados.

---

### Bloque 2 — Estado del componente

```tsx
export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const navigate = useNavigate()
```

| Estado | Inicial | Para qué |
|---|---|---|
| `email` | `''` | El texto del campo de email |
| `password` | `''` | El texto del campo de contraseña |
| `error` | `''` | Mensaje de error a mostrar (vacío = sin error) |
| `isLoading` | `false` | Si la petición está en curso (deshabilita el botón) |

**`const navigate = useNavigate()`**
- `useNavigate` devuelve una función. Al llamar `navigate('/dashboard')`, la URL cambia a `/dashboard` y React Router renderiza el componente correspondiente.

---

### Bloque 3 — El manejador de submit

```tsx
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)
```

**`async (e: React.FormEvent) => {`**
- `e: React.FormEvent` → El evento del formulario. `React.FormEvent` es el tipo TypeScript de los eventos de formulario HTML.

**`e.preventDefault()`**
- **Muy importante**. Por defecto, cuando un formulario HTML se envía, el navegador recarga la página (comportamiento nativo de HTML).
- `preventDefault()` cancela ese comportamiento por defecto, permitiendo que React gestione el submit con JavaScript (sin recargar).

**`setError('')`**
- Limpia cualquier error anterior al intentar de nuevo.

**`setIsLoading(true)`**
- Activa el estado de carga. El botón mostrará "Iniciando sesión..." y estará deshabilitado.

---

### Bloque 4 — La petición de login

```tsx
        try {
            const params = new URLSearchParams()
            params.append('username', email)
            params.append('password', password)

            const response = await axios.post(
                'http://localhost:8000/api/v1/auth/login/access-token',
                params.toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                }
            )
```

**`new URLSearchParams()`**
- Clase nativa del navegador para construir pares clave=valor en formato URL.
- Resultado de `params.toString()`: `"username=user%40email.com&password=mi_pass"`.

**¿Por qué no JSON?**
- El endpoint de login del backend (`OAuth2PasswordRequestForm`) espera datos en formato `application/x-www-form-urlencoded`, que es el formato estándar OAuth2 para el flujo de contraseña.
- Todos los demás endpoints aceptan JSON, pero este en particular usa el estándar de formularios.

**`'Content-Type': 'application/x-www-form-urlencoded'`**
- Cabecera que le dice al servidor el formato del cuerpo de la petición.
- Sin esta cabecera, el servidor no sabría cómo parsear los datos.

---

```tsx
            localStorage.setItem('access_token', response.data.access_token)
            navigate('/dashboard')
```

**`localStorage.setItem('access_token', response.data.access_token)`**
- `response.data` → El JSON de respuesta: `{"access_token": "eyJ...", "token_type": "bearer"}`.
- `.access_token` → El token JWT.
- `localStorage.setItem('clave', 'valor')` → Guarda el token en el almacenamiento local del navegador.
- El token persiste aunque el usuario cierre y reabra el navegador (hasta que expire o lo borremos).

**`navigate('/dashboard')`**
- Redirige al usuario al Dashboard. No hay recarga de página: React Router simplemente renderiza el componente `<Dashboard />`.

---

### Bloque 5 — Manejo de errores y estado de carga

```tsx
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Error al iniciar sesión. Verifica tus credenciales.')
        } finally {
            setIsLoading(false)
        }
```

**`err.response?.data?.detail`**
- `err.response` → La respuesta HTTP de error (ej: `{status: 401, data: {detail: "Email o contraseña incorrectos"}}`).
- `?.data?.detail` → Chaining seguro: si `response` o `data` son null, devuelve `undefined` sin error.
- `|| 'Error...'` → Si `detail` es undefined (error de red, sin respuesta del servidor), muestra un mensaje genérico.

---

### Bloque 6 — El JSX del formulario

```tsx
    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4">
```

- `flex items-center justify-center` → CSS Flexbox. Centra el contenido tanto vertical como horizontalmente. Es la forma más simple de centrar algo en pantalla.
- `bg-gradient-to-br from-slate-100 to-slate-200` → Fondo gris claro con gradiente.

---

```tsx
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                />
```

**`onSubmit={handleSubmit}`**
- El formulario llama a `handleSubmit` cuando el usuario pulsa Enter o el botón de submit.

**`type="email"`**
- El navegador valida automáticamente que el valor tenga formato de email antes de enviar el formulario.

**`value={email}`**
- Vincula el valor del input al estado `email`. El formulario es **controlado**.

**`onChange={(e) => setEmail(e.target.value)}`**
- `e` → El evento de cambio del input.
- `e.target` → El elemento HTML del input.
- `e.target.value` → El texto actual del campo.
- Cada vez que el usuario escribe un carácter, `setEmail` actualiza el estado, y React re-renderiza con el nuevo valor.

**`required`**
- HTML5 nativo. El navegador impide el envío del formulario si está vacío.

**`disabled={isLoading}`**
- Deshabilita el campo mientras la petición está en curso. Previene que el usuario modifique los datos mientras se procesan.

---

```tsx
                <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                >
                    {isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
                </Button>
```

**`type="submit"`**
- Hace que el botón envíe el formulario al hacer clic (dispara el evento `onSubmit`).

**`{isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión'}`**
- **Operador ternario**: `condición ? valorSiTrue : valorSiFalse`.
- Mientras carga: "Iniciando sesión..." + botón deshabilitado.
- Sin cargar: "Iniciar Sesión" + botón activo.
- Proporciona feedback visual inmediato al usuario.

---

## Flujo de Datos del Login

```
Usuario escribe email+contraseña
        │
        ▼ (clic en "Iniciar Sesión")
handleSubmit(e)
│   e.preventDefault()
│   setIsLoading(true)
│        │
│        ▼
│   POST /api/v1/auth/login/access-token
│   {username: email, password: password}
│        │
│   [backend verifica bcrypt, genera JWT]
│        │
│    ◄── {access_token: "eyJ..."}
│        │
│   localStorage.setItem('access_token', token)
│   navigate('/dashboard')
│        │
│   [React Router renderiza <Dashboard />]
│
└── [Si error]
    setError(mensaje)
    [Aparece el div rojo con el mensaje]
```
