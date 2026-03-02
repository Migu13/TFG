# Archivos raíz del Frontend — Documentación Ultra-Detallada

Estos son los archivos que aparecen en la carpeta raíz de `frontend/` pero que todavía no tenían documentación propia.

---

# `index.html` — La única página HTML del proyecto

## ¿Qué es esta pieza?

```html
<!doctype html>
<html lang="es">

<head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Vulnerability Manager</title>
</head>

<body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
</body>

</html>
```

Este es el único archivo HTML de toda la aplicación frontend. React genera **todo el HTML** de las páginas dinámicamente desde JavaScript. Este archivo solo proporciona el "esqueleto" mínimo.

---

## Análisis Línea por Línea

```html
<!doctype html>
```

**`<!doctype html>`**
- Declaración de tipo de documento. Le dice al navegador que interprete este archivo como HTML5.
- Sin esto, los navegadores antiguos entrarían en "quirks mode" (modo de compatibilidad con HTML antiguo) con comportamientos impredecibles.
- No es una etiqueta HTML, es una instrucción de procesamiento.

---

```html
<html lang="es">
```

**`lang="es"`**
- Declara el idioma principal del documento.
- Beneficios:
  1. Los lectores de pantalla (para personas con discapacidad visual) pronuncian el texto en el idioma correcto.
  2. Los motores de búsqueda (SEO) saben en qué idioma está el contenido.
  3. Los navegadores pueden ofrecer la traducción correcta.
- `"es"` → código ISO 639-1 para español.

---

```html
<head>
    <meta charset="UTF-8" />
```

**`<head>`**
- Sección de metadatos: información sobre el documento que el navegador necesita pero que el usuario no ve directamente.

**`<meta charset="UTF-8" />`**
- Charset (conjunto de caracteres) de codificación.
- **UTF-8** es el estándar mundial: soporta todos los caracteres de todos los idiomas (español: ñ, á, é; japonés: 漢字; árabe: عربي; emojis 😊).
- Sin esto, los caracteres especiales como `ñ` y `á` aparecerían como símbolos extraños.

---

```html
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
```

**`<link rel="icon">`**
- Define el **favicon**: el pequeño icono que aparece en la pestaña del navegador.
- `rel="icon"` → Tipo de relación: icono del sitio.
- `type="image/svg+xml"` → Formato SVG (gráfico vectorial escalable, se ve nítido a cualquier tamaño).
- `href="/vite.svg"` → Ruta al archivo del icono (la llama de Vite por defecto).

---

```html
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
```

**`name="viewport"`**
- El viewport es el área visible del navegador en el dispositivo.
- Sin esta línea, los móviles renderizan la página como si fuera un escritorio de 960px y luego hacen zoom out → la página se ve diminuta.
- `width=device-width` → Ancho del viewport igual al ancho del dispositivo.
- `initial-scale=1.0` → Sin zoom inicial.
- Esta línea es **imprescindible** para que el diseño responsive (adaptable) de Tailwind funcione en móvil.

---

```html
    <title>Vulnerability Manager</title>
```

**`<title>`**
- El texto que aparece en la pestaña del navegador y en las búsquedas de Google.
- Es un factor de SEO (aunque esta app no necesita SEO al ser privada).

---

```html
<body>
    <div id="root"></div>
```

**`<div id="root"></div>`**
- El div más importante de todo el frontend.
- **Empieza completamente vacío**. No tiene ningún contenido HTML.
- React "monta" toda la aplicación dentro de este div.
- En `main.tsx`: `document.getElementById('root')` → busca exactamente este elemento.
- Después de que React arranque, este div contendrá toda la UI generada dinámicamente.

> **💡 ¿Por qué solo un div vacío?**
> Una **SPA** (Single Page Application) tiene este funcionamiento:
> 1. El navegador descarga `index.html` (casi vacío).
> 2. El navegador descarga `main.tsx` compilado → el JavaScript de toda la app.
> 3. JavaScript genera el HTML real del Dashboard, Login, etc.
> 4. Cuando navegas entre páginas, JavaScript actualiza el div sin hacer nuevas peticiones HTML.
>
> Ventaja: Navegación instantánea entre páginas (sin recarga).  
> Desventaja: Si JavaScript no carga, el usuario ve una página en blanco.

---

```html
    <script type="module" src="/src/main.tsx"></script>
```

**`<script type="module">`**
- `type="module"` → Carga el script como un módulo ES (soporta `import/export`).
- `src="/src/main.tsx"` → Apunta a `main.tsx`. **Vite** intercepta esta petición y:
  1. Compila TypeScript a JavaScript.
  2. Transforma JSX a JavaScript puro.
  3. Devuelve el resultado al navegador en tiempo real.
- En producción (`npm run build`), Vite reemplaza esta línea con el bundle compilado y optimizado.

---

# `tsconfig.node.json` — TypeScript para la configuración de Node

```json
{
    "compilerOptions": {
        "composite": true,
        "skipLibCheck": true,
        "module": "ESNext",
        "moduleResolution": "bundler",
        "allowSyntheticDefaultImports": true
    },
    "include": ["vite.config.ts"]
}
```

## ¿Por qué existe este archivo además de `tsconfig.json`?

El proyecto tiene **dos contextos de TypeScript**:

1. **El código de la aplicación** (`src/`): Se ejecuta en el **navegador**. Tiene acceso a `document`, `window`, `fetch`, etc.
2. **La configuración de Vite** (`vite.config.ts`): Se ejecuta en **Node.js** durante el desarrollo y el build. Tiene acceso a `path`, `__dirname`, el sistema de archivos, etc.

Estos dos contextos tienen APIs completamente distintas. Un solo `tsconfig.json` no puede manejar ambos de forma correcta.

La solución: **dos archivos de configuración TypeScript**:
- `tsconfig.json` → Para el código de la app (navegador).
- `tsconfig.node.json` → Solo para `vite.config.ts` (Node.js).

---

## Análisis Línea por Línea

**`"composite": true`**
- Habilita las **referencias de proyecto** de TypeScript.
- Permite que `tsconfig.json` referencie `tsconfig.node.json` (`"references": [{"path": "./tsconfig.node.json"}]`).
- TypeScript puede compilar múltiples proyectos relacionados de forma más eficiente, con caché de compilación incremental.

**`"skipLibCheck": true`**
- No verifica los tipos en los archivos de definición de tipos (`.d.ts`) de las librerías externas.
- Acelera la verificación y evita errores de librerías mal tipadas que no podemos controlar.

**`"module": "ESNext"`**
- `vite.config.ts` usa módulos ESNext (`import/export`).

**`"moduleResolution": "bundler"`**
- Modo de resolución compatible con Vite.

**`"allowSyntheticDefaultImports": true`**
- Permite `import path from 'path'` aunque el módulo `path` de Node.js no tenga un export default técnico.
- Sin esto: `import * as path from 'path'` (más verboso).

**`"include": ["vite.config.ts"]`**
- Este config de TypeScript **solo aplica a `vite.config.ts`**. Nada más.

---

# `package-lock.json` — El candado de las dependencias

## ¿Qué es esta pieza?

`package-lock.json` es un archivo generado automáticamente por npm. **Nunca se edita a mano**.

## El problema que resuelve

`package.json` especifica versiones con rangos:
```json
"react": "^18.2.0"
```

El `^` significa "cualquier versión compatible: 18.2.0, 18.2.1, 18.3.0... pero no 19.0.0".

El problema: el día que instalas el proyecto, npm instala `18.2.0`. Seis meses después, alguien más instala el proyecto y npm instala `18.3.5` (que salió mientras tanto). El proyecto funciona diferente en dos máquinas.

## La solución: package-lock.json

`package-lock.json` registra la versión **exacta** de cada paquete y de todas sus dependencias:

```json
{
  "packages": {
    "node_modules/react": {
      "version": "18.2.0",           ← versión exacta instalada
      "resolved": "https://registry.npmjs.org/react/-/react-18.2.0.tgz",
      "integrity": "sha512-..."      ← hash de verificación de integridad
    }
  }
}
```

Cuando alguien hace `npm install` con `package-lock.json` presente, npm instala **exactamente** las mismas versiones, sin importar las actualizaciones que haya habido.

## ¿Por qué tiene miles de líneas?

El `package-lock.json` de este proyecto tiene miles de líneas porque registra no solo tus 20 dependencias directas, sino también **todas sus dependencias**, y las dependencias de esas dependencias, recursivamente.

Por ejemplo: `react` depende de `loose-envify`, que depende de `js-tokens`. Todos aparecen en el lock file.

## El campo `integrity`

```json
"integrity": "sha512-abc123..."
```

Este hash (SHA-512) es la huella digital del archivo .tgz descargado. Cuando npm instala, verifica que el archivo descargado tiene exactamente este hash. Si difiere, npm rechaza la instalación.

**¿Para qué?** Protección contra ataques a la cadena de suministro: si alguien hackeara el servidor de npm y subiera una versión maliciosa de un paquete, el hash no coincidiría y la instalación fallaría.

---

## Resumen de todos los archivos raíz del frontend

| Archivo | Quién lo crea | Quién lo lee | Para qué |
|---|---|---|---|
| `index.html` | Tú (con Vite) | El navegador | El único HTML real de la SPA |
| `package.json` | Tú | npm, Node.js | Lista de dependencias y scripts |
| `package-lock.json` | npm (auto) | npm | Versiones exactas de todo |
| `vite.config.ts` | Tú | Vite | Configuración del servidor de dev y bundler |
| `tsconfig.json` | Tú | TypeScript | Configuración del compilador TS para la app |
| `tsconfig.node.json` | Tú | TypeScript | Configuración TS solo para vite.config.ts |
| `tailwind.config.js` | Tú | TailwindCSS | Sistema de diseño, colores, animaciones |
| `postcss.config.js` | Tú | PostCSS | Pipeline de procesado de CSS |
