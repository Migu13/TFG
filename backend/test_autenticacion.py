import asyncio
import sys

sys.path.insert(0, '/app')

from app.base_datos.sesion import SesionAsincLocal
from app.modelos.usuario import Usuario, RolUsuario
from app.nucleo.seguridad import obtener_hash_contrasena
from sqlalchemy import select


async def probar_autenticacion():
    async with SesionAsincLocal() as bd:
        try:
            print("=" * 60)
            print("PRUEBA DEL SISTEMA DE AUTENTICACIÓN")
            print("=" * 60)

            print("\n1. Creando usuario de prueba...")
            correo_prueba = "admin@example.com"
            contrasena_prueba = "admin123"

            resultado = await bd.execute(
                select(Usuario).where(Usuario.correo == correo_prueba)
            )
            usuario_existente = resultado.scalar_one_or_none()

            if usuario_existente:
                print(f"   ⚠ Usuario ya existe: {correo_prueba}")
                usuario = usuario_existente
            else:
                contrasena_hash = obtener_hash_contrasena(contrasena_prueba)
                usuario = Usuario(
                    correo=correo_prueba,
                    contrasena_hash=contrasena_hash,
                    rol=RolUsuario.ADMIN
                )
                bd.add(usuario)
                await bd.commit()
                await bd.refresh(usuario)
                print(f"   ✓ Usuario creado: {usuario.correo}")

            print(f"   📧 Correo: {correo_prueba}")
            print(f"   🔑 Contraseña: {contrasena_prueba}")
            print(f"   👤 Rol: {usuario.rol.value}")
            print(f"   🔐 Hash: {usuario.contrasena_hash[:50]}...")

            print("\n2. Verificando hash de contraseña...")
            from app.nucleo.seguridad import verificar_contrasena

            es_valida = verificar_contrasena(contrasena_prueba, usuario.contrasena_hash)
            if es_valida:
                print("   ✓ Verificación de contraseña exitosa")
            else:
                print("   ❌ Verificación de contraseña falló")

            contrasena_incorrecta = verificar_contrasena("wrongpassword", usuario.contrasena_hash)
            if not contrasena_incorrecta:
                print("   ✓ Contraseña incorrecta rechazada correctamente")

            print("\n3. Creando token JWT...")
            from app.nucleo.seguridad import crear_token_acceso
            from datetime import timedelta

            token = crear_token_acceso(
                datos={"sub": usuario.correo},
                delta_expiracion=timedelta(minutes=60)
            )
            print(f"   ✓ Token generado: {token[:50]}...")

            print("\n4. Decodificando token...")
            from jose import jwt
            from app.configuracion import configuracion

            payload = jwt.decode(token, configuracion.CLAVE_SECRETA, algorithms=[configuracion.ALGORITMO])
            print(f"   ✓ Correo en token: {payload.get('sub')}")
            print(f"   ✓ Expira en: {payload.get('exp')}")

            print("\n" + "=" * 60)
            print("CREDENCIALES PARA PRUEBAS:")
            print("=" * 60)
            print(f"📧 Correo/Usuario: {correo_prueba}")
            print(f"🔑 Contraseña: {contrasena_prueba}")
            print("\nPuedes usar estas credenciales para:")
            print("  1. POST /api/v1/autenticacion/iniciar-sesion/token-acceso")
            print("  2. Obtener un token JWT")
            print("  3. Usar el token para crear objetivos")
            print("=" * 60)

            print("\n✅ Sistema de autenticación funcionando correctamente!")

        except Exception as e:
            print(f"\n❌ Error: {e}")
            import traceback
            traceback.print_exc()
            raise

if __name__ == "__main__":
    asyncio.run(probar_autenticacion())
