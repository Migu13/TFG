import asyncio
import sys
from sqlalchemy import select

sys.path.insert(0, '/app')

from app.base_datos.sesion import SesionAsincLocal
from app.modelos.usuario import Usuario, RolUsuario
from app.modelos.objetivo import Objetivo, TipoObjetivo


async def probar_api():
    async with SesionAsincLocal() as bd:
        try:
            print("1. Creando usuario de prueba...")
            usuario_prueba = Usuario(
                correo="test@example.com",
                contrasena_hash="hashed_password_here",
                rol=RolUsuario.CLIENTE
            )
            bd.add(usuario_prueba)
            await bd.commit()
            await bd.refresh(usuario_prueba)
            print(f"   ✓ Usuario creado: ID={usuario_prueba.id}, Correo={usuario_prueba.correo}")

            print("\n2. Creando objetivo de prueba...")
            objetivo_prueba = Objetivo(
                nombre="Servidor Producción",
                tipo=TipoObjetivo.IP,
                valor_objetivo="192.168.1.100",
                usuario_id=usuario_prueba.id
            )
            bd.add(objetivo_prueba)
            await bd.commit()
            await bd.refresh(objetivo_prueba)
            print(f"   ✓ Objetivo creado: ID={objetivo_prueba.id}, Nombre={objetivo_prueba.nombre}")

            print("\n3. Listando todos los objetivos...")
            resultado = await bd.execute(select(Objetivo))
            objetivos = resultado.scalars().all()
            print(f"   ✓ Total de objetivos: {len(objetivos)}")
            for objetivo in objetivos:
                print(f"     - {objetivo.nombre} ({objetivo.tipo.value}): {objetivo.valor_objetivo}")

            print("\n✅ Todas las pruebas completadas exitosamente!")

        except Exception as e:
            print(f"\n❌ Error: {e}")
            raise

if __name__ == "__main__":
    asyncio.run(probar_api())
