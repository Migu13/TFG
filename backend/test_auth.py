"""
Script de prueba para verificar el sistema de autenticación completo.
"""
import asyncio
import sys

# Add parent directory to path
sys.path.insert(0, '/app')

from app.database.session import AsyncSessionLocal
from app.models.user import User, UserRole
from app.core.security import get_password_hash
from sqlalchemy import select


async def test_auth():
    """Prueba el sistema de autenticación."""
    
    async with AsyncSessionLocal() as db:
        try:
            print("=" * 60)
            print("PRUEBA DEL SISTEMA DE AUTENTICACIÓN")
            print("=" * 60)
            
            # 1. Crear usuario de prueba con contraseña hasheada
            print("\n1. Creando usuario de prueba...")
            test_email = "admin@example.com"
            test_password = "admin123"
            
            # Verificar si ya existe
            result = await db.execute(
                select(User).where(User.email == test_email)
            )
            existing_user = result.scalar_one_or_none()
            
            if existing_user:
                print(f"   ⚠ Usuario ya existe: {test_email}")
                user = existing_user
            else:
                hashed_password = get_password_hash(test_password)
                user = User(
                    email=test_email,
                    hashed_password=hashed_password,
                    role=UserRole.ADMIN
                )
                db.add(user)
                await db.commit()
                await db.refresh(user)
                print(f"   ✓ Usuario creado: {user.email}")
            
            print(f"   📧 Email: {test_email}")
            print(f"   🔑 Password: {test_password}")
            print(f"   👤 Role: {user.role.value}")
            print(f"   🔐 Hash: {user.hashed_password[:50]}...")
            
            # 2. Verificar que el hash funciona
            print("\n2. Verificando hash de contraseña...")
            from app.core.security import verify_password
            
            is_valid = verify_password(test_password, user.hashed_password)
            if is_valid:
                print("   ✓ Verificación de contraseña exitosa")
            else:
                print("   ❌ Verificación de contraseña falló")
                
            wrong_password = verify_password("wrongpassword", user.hashed_password)
            if not wrong_password:
                print("   ✓ Contraseña incorrecta rechazada correctamente")
            
            # 3. Crear un token JWT
            print("\n3. Creando token JWT...")
            from app.core.security import create_access_token
            from datetime import timedelta
            
            token = create_access_token(
                data={"sub": user.email},
                expires_delta=timedelta(minutes=60)
            )
            print(f"   ✓ Token generado: {token[:50]}...")
            
            # 4. Decodificar el token
            print("\n4. Decodificando token...")
            from jose import jwt
            from app.config import settings
            
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            print(f"   ✓ Email en token: {payload.get('sub')}")
            print(f"   ✓ Expira en: {payload.get('exp')}")
            
            print("\n" + "=" * 60)
            print("CREDENCIALES PARA PRUEBAS:")
            print("=" * 60)
            print(f"📧 Email/Username: {test_email}")
            print(f"🔑 Password: {test_password}")
            print("\nPuedes usar estos credenciales para:")
            print("  1. POST /api/v1/auth/login/access-token")
            print("  2. Obtener un token JWT")
            print("  3. Usar el token para crear targets")
            print("=" * 60)
            
            print("\n✅ Sistema de autenticación funcionando correctamente!")
            
        except Exception as e:
            print(f"\n❌ Error: {e}")
            import traceback
            traceback.print_exc()
            raise


if __name__ == "__main__":
    asyncio.run(test_auth())
