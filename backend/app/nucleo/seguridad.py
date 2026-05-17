from datetime import datetime, timedelta
from jose import jwt
from passlib.context import CryptContext
from app.configuracion import configuracion

contexto_contrasena = CryptContext(schemes=["bcrypt"], deprecated="auto")
def verificar_contrasena(contrasena_plana: str, contrasena_hash: str) -> bool:
    return contexto_contrasena.verify(contrasena_plana, contrasena_hash)

def obtener_hash_contrasena(contrasena: str) -> str:
    return contexto_contrasena.hash(contrasena)

def crear_token_acceso(datos: dict, delta_expiracion: timedelta | None = None) -> str:
    datos_codificar = datos.copy()
    if delta_expiracion:
        expiracion = datetime.utcnow() + delta_expiracion
    else:
        expiracion = datetime.utcnow() + timedelta(
            minutes=configuracion.MINUTOS_EXPIRACION_TOKEN
        )
    datos_codificar.update({"exp": expiracion})
    jwt_codificado = jwt.encode(
        datos_codificar, configuracion.CLAVE_SECRETA, algorithm=configuracion.ALGORITMO
    )
    return jwt_codificado
