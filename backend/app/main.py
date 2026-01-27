from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import targets, auth, users

app = FastAPI(
    title="Vulnerability Manager API",
    description="API para gestión de vulnerabilidades",
    version="1.0.0"
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite default port
        "http://localhost:3000",  # Create React App default port
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
app.include_router(targets.router, prefix="/api/v1/targets", tags=["targets"])

@app.get("/")
async def root():
    """Endpoint raíz para verificar que el backend está funcionando"""
    return {"message": "Backend funcionando"}

@app.get("/health")
async def health_check():
    """Endpoint de health check"""
    return {"status": "healthy", "service": "vulnerability-manager-backend"}
