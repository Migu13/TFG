from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencias import obtener_usuario_actual
from app.base_datos.sesion import obtener_bd
from app.modelos.objetivo import Objetivo
from app.modelos.usuario import Usuario
from app.esquemas.objetivo import CrearObjetivo, RespuestaObjetivo
from app.servicios.escaner_nmap import escanear_objetivo
from app.servicios.generador_reportes import generar_reporte_pdf
from app.servicios.escaner_whatweb import escanear_objetivo_web

enrutador = APIRouter()


async def _obtener_objetivo_del_usuario(
    objetivo_id: int, usuario_actual: Usuario, bd: AsyncSession
) -> Objetivo:
    resultado = await bd.execute(
        select(Objetivo).where(Objetivo.id == objetivo_id, Objetivo.usuario_id == usuario_actual.id)
    )
    objetivo = resultado.scalar_one_or_none()
    if not objetivo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Objetivo con id {objetivo_id} no encontrado",
        )
    return objetivo


@enrutador.post("/", response_model=RespuestaObjetivo, status_code=status.HTTP_201_CREATED)
async def crear_objetivo(
    datos_objetivo: CrearObjetivo,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    nuevo_objetivo = Objetivo(
        nombre=datos_objetivo.nombre,
        tipo=datos_objetivo.tipo,
        valor_objetivo=datos_objetivo.valor_objetivo,
        usuario_id=usuario_actual.id,
        categoria_escaneo=datos_objetivo.categoria_escaneo,
    )
    bd.add(nuevo_objetivo)
    await bd.commit()
    await bd.refresh(nuevo_objetivo)
    return nuevo_objetivo


@enrutador.get("/", response_model=List[RespuestaObjetivo])
async def listar_objetivos(
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
    saltar: int = 0,
    limite: int = 100,
    categoria_escaneo: Optional[str] = Query(
        default=None, description="Filtrar por categoría: nmap o whatweb"
    ),
):
    consulta = select(Objetivo).where(Objetivo.usuario_id == usuario_actual.id)
    if categoria_escaneo:
        consulta = consulta.where(Objetivo.categoria_escaneo == categoria_escaneo)
    consulta = consulta.offset(saltar).limit(limite)
    resultado = await bd.execute(consulta)
    objetivos = resultado.scalars().all()
    return objetivos


@enrutador.get("/{objetivo_id}", response_model=RespuestaObjetivo)
async def obtener_objetivo(
    objetivo_id: int,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    return await _obtener_objetivo_del_usuario(objetivo_id, usuario_actual, bd)


@enrutador.post("/{objetivo_id}/escaneo", response_model=RespuestaObjetivo)
async def iniciar_escaneo(
    objetivo_id: int,
    tareas_fondo: BackgroundTasks,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    objetivo = await _obtener_objetivo_del_usuario(objetivo_id, usuario_actual, bd)
    objetivo.estado = "Escaneando"
    await bd.commit()
    await bd.refresh(objetivo)
    tareas_fondo.add_task(escanear_objetivo, objetivo_id, objetivo.valor_objetivo, bd)
    return objetivo


@enrutador.post("/{objetivo_id}/escaneo/web", response_model=RespuestaObjetivo)
async def iniciar_escaneo_web(
    objetivo_id: int,
    tareas_fondo: BackgroundTasks,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    objetivo = await _obtener_objetivo_del_usuario(objetivo_id, usuario_actual, bd)
    objetivo.estado = "Escaneando"
    await bd.commit()
    await bd.refresh(objetivo)
    tareas_fondo.add_task(escanear_objetivo_web, objetivo_id, objetivo.valor_objetivo, bd)
    return objetivo


@enrutador.delete("/{objetivo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_objetivo(
    objetivo_id: int,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    objetivo = await _obtener_objetivo_del_usuario(objetivo_id, usuario_actual, bd)
    await bd.delete(objetivo)
    await bd.commit()


@enrutador.get("/{objetivo_id}/reporte")
async def descargar_reporte(
    objetivo_id: int,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    objetivo = await _obtener_objetivo_del_usuario(objetivo_id, usuario_actual, bd)
    if objetivo.estado != "Finalizado":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El reporte solo está disponible para objetivos en estado Finalizado",
        )
    try:
        buffer = generar_reporte_pdf(objetivo)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error en el servidor al construir el documento: {str(e)}",
        )
    nombre_seguro = "".join([c if c.isalnum() else "_" for c in objetivo.nombre])
    cabeceras = {"Content-Disposition": f'attachment; filename="reporte_{nombre_seguro}.pdf"'}
    return StreamingResponse(buffer, media_type="application/pdf", headers=cabeceras)


@enrutador.get("/reporte-unificado/pdf")
async def descargar_reporte_unificado(
    objetivo_valor: str,
    bd: AsyncSession = Depends(obtener_bd),
    usuario_actual: Usuario = Depends(obtener_usuario_actual),
):
    from sqlalchemy import select

    from app.modelos.objetivo import Objetivo

    resultado = await bd.execute(
        select(Objetivo).where(
            Objetivo.usuario_id == usuario_actual.id, Objetivo.valor_objetivo == objetivo_valor
        )
    )
    objetivos = resultado.scalars().all()
    if not objetivos:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontraron objetivos para {objetivo_valor}",
        )
    objetivo_unificado = Objetivo(
        nombre=objetivos[0].nombre,
        valor_objetivo=objetivo_valor,
        tipo=objetivos[0].tipo,
        estado="Finalizado",
    )
    tiene_escaneos_completados = False
    for o in objetivos:
        if o.estado == "Finalizado":
            tiene_escaneos_completados = True
            if o.categoria_escaneo == "nmap" and o.resultados_escaneo:
                objetivo_unificado.resultados_escaneo = o.resultados_escaneo
            elif o.categoria_escaneo in ["whatweb", "wappalyzer"] and o.pila_tecnologica:
                objetivo_unificado.pila_tecnologica = o.pila_tecnologica
    if not tiene_escaneos_completados:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El reporte solo está disponible si hay al menos un escaneo Finalizado para este objetivo.",
        )
    try:
        buffer = generar_reporte_pdf(objetivo_unificado)
    except Exception as e:
        import traceback

        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error en el servidor al construir el documento: {str(e)}",
        )
    nombre_seguro = "".join([c if c.isalnum() else "_" for c in objetivo_valor])
    cabeceras = {"Content-Disposition": f'attachment; filename="reporte_{nombre_seguro}.pdf"'}
    return StreamingResponse(buffer, media_type="application/pdf", headers=cabeceras)
