from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import targets, auth, users, config

app =FastAPI (
title ="Vulnerability Manager API",
description ="API para gestión de vulnerabilidades",
version ="1.0.0"
)

app .add_middleware (
CORSMiddleware ,
allow_origins =[
"http://localhost:5173",
"http://localhost:3000",
],
allow_credentials =True ,
allow_methods =["*"],
allow_headers =["*"],
)

app .include_router (auth .router ,prefix ="/api/v1/auth",tags =["auth"])
app .include_router (users .router ,prefix ="/api/v1/users",tags =["users"])
app .include_router (targets .router ,prefix ="/api/v1/targets",tags =["targets"])
app .include_router (config .router ,prefix ="/api/v1/config",tags =["config"])

@app .get ("/")
async def root ():
    """Endpoint raíz para verificar que el backend está funcionando"""
    return {"message":"Backend funcionando"}

@app .get ("/health")
async def health_check ():
    """Endpoint de health check"""
    return {"status":"healthy","service":"vulnerability-manager-backend"}
