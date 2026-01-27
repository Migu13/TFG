# Vulnerability Manager

Sistema de gestión de vulnerabilidades desarrollado con FastAPI y React.

## 🚀 Tecnologías

### Backend
- **FastAPI**: Framework web moderno y rápido
- **PostgreSQL 15**: Base de datos relacional
- **SQLAlchemy**: ORM para Python
- **Uvicorn**: Servidor ASGI

### Frontend
- **React 18**: Biblioteca de UI
- **TypeScript**: Tipado estático
- **Vite**: Build tool y dev server
- **Axios**: Cliente HTTP

## 📦 Requisitos Previos

- Docker
- Docker Compose

## 🛠️ Instalación y Uso

### Levantar el entorno completo

```bash
docker-compose up --build
```

### Acceder a los servicios

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **Backend Docs**: http://localhost:8000/docs
- **PostgreSQL**: localhost:5432

### Comandos útiles

```bash
# Levantar servicios en background
docker-compose up -d

# Ver logs
docker-compose logs -f

# Ver logs de un servicio específico
docker-compose logs -f backend

# Detener servicios
docker-compose down

# Detener y eliminar volúmenes
docker-compose down -v

# Reconstruir servicios
docker-compose up --build
```

## 📁 Estructura del Proyecto

```
TFG/
├── backend/              # API FastAPI
│   ├── app/
│   │   ├── api/         # Rutas y endpoints
│   │   ├── models/      # Modelos de base de datos
│   │   ├── schemas/     # Esquemas Pydantic
│   │   ├── services/    # Lógica de negocio
│   │   └── database/    # Configuración de BD
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/             # React + TypeScript
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml   # Orquestación de servicios
```

## 🔧 Desarrollo

### Backend

El backend se ejecuta con hot-reload habilitado. Cualquier cambio en el código se reflejará automáticamente.

### Frontend

El frontend también tiene hot-reload. Los cambios en los archivos `.tsx`, `.ts`, y `.css` se actualizarán automáticamente en el navegador.

## 📝 Variables de Entorno

### Backend (.env)
```
DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/vulnerability_manager
APP_ENV=development
DEBUG=True
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000
```

## 🎓 TFG - DAM

Proyecto de Trabajo de Fin de Grado para el ciclo de Desarrollo de Aplicaciones Multiplataforma.

**Objetivo**: Sistema de gestión y análisis de vulnerabilidades de seguridad.

---

Desarrollado con ❤️ para el TFG de DAM
