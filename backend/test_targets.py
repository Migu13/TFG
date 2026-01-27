"""
Script de prueba para verificar la API de Targets.
"""
import asyncio
import sys
from sqlalchemy import select

# Add parent directory to path
sys.path.insert(0, '/app')

from app.database.session import AsyncSessionLocal
from app.models.user import User, UserRole
from app.models.target import Target, TargetType


async def test_api():
    """Prueba la creación de usuarios y targets."""
    
    async with AsyncSessionLocal() as db:
        try:
            # 1. Crear un usuario de prueba
            print("1. Creando usuario de prueba...")
            test_user = User(
                email="test@example.com",
                hashed_password="hashed_password_here",
                role=UserRole.CLIENT
            )
            db.add(test_user)
            await db.commit()
            await db.refresh(test_user)
            print(f"   ✓ Usuario creado: ID={test_user.id}, Email={test_user.email}")
            
            # 2. Crear un target de prueba
            print("\n2. Creando target de prueba...")
            test_target = Target(
                name="Production Server",
                type=TargetType.IP,
                target_value="192.168.1.100",
                user_id=test_user.id
            )
            db.add(test_target)
            await db.commit()
            await db.refresh(test_target)
            print(f"   ✓ Target creado: ID={test_target.id}, Name={test_target.name}")
            
            # 3. Listar todos los targets
            print("\n3. Listando todos los targets...")
            result = await db.execute(select(Target))
            targets = result.scalars().all()
            print(f"   ✓ Total de targets: {len(targets)}")
            for target in targets:
                print(f"     - {target.name} ({target.type.value}): {target.target_value}")
            
            print("\n✅ Todas las pruebas completadas exitosamente!")
            
        except Exception as e:
            print(f"\n❌ Error: {e}")
            raise


if __name__ == "__main__":
    asyncio.run(test_api())
