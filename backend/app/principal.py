from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.rutas import autenticacion, configuracion, objetivos, usuarios

aplicacion = FastAPI(
    title="Vulnerability Manager API",
    description="API para gestión de vulnerabilidades",
    version="1.0.0",
)
aplicacion.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
aplicacion.include_router(autenticacion.enrutador, prefix="/api/v1/autenticacion", tags=["autenticacion"])
aplicacion.include_router(usuarios.enrutador, prefix="/api/v1/usuarios", tags=["usuarios"])
aplicacion.include_router(objetivos.enrutador, prefix="/api/v1/objetivos", tags=["objetivos"])
aplicacion.include_router(configuracion.enrutador, prefix="/api/v1/configuracion", tags=["configuracion"])

@aplicacion.get("/")
async def raiz():
    return {"mensaje": "Backend funcionando"}

@aplicacion.get("/salud")
async def verificar_salud():
    return {"estado": "saludable", "servicio": "vulnerability-manager-backend"}
