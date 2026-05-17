import io
import json

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.modelos.objetivo import Objetivo


def generar_reporte_pdf(objetivo: Objetivo) -> io.BytesIO:
    buffer = io.BytesIO()
    documento = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=40,
        leftMargin=40,
        topMargin=50,
        bottomMargin=50,
    )
    estilos = getSampleStyleSheet()
    estilo_titulo = ParagraphStyle(
        "EstiloTitulo",
        parent=estilos["Heading1"],
        fontSize=24,
        textColor=colors.HexColor("#4f46e5"),
        spaceAfter=20,
    )
    estilo_h2 = ParagraphStyle(
        "EstiloH2",
        parent=estilos["Heading2"],
        fontSize=16,
        textColor=colors.HexColor("#334155"),
        spaceBefore=20,
        spaceAfter=10,
        borderPadding=5,
    )
    estilo_normal = estilos["Normal"]
    elementos = []
    elementos.append(Paragraph("Reporte de Escaneo", estilo_titulo))
    elementos.append(Paragraph(f"<b>Objetivo:</b> {objetivo.nombre}", estilo_normal))
    elementos.append(Paragraph(f"<b>Dirección:</b> {objetivo.valor_objetivo}", estilo_normal))
    elementos.append(Paragraph(f"<b>Tipo:</b> {objetivo.tipo}", estilo_normal))
    elementos.append(Paragraph(f"<b>Estado:</b> {objetivo.estado}", estilo_normal))
    import datetime

    elementos.append(
        Paragraph(
            f"<b>Fecha:</b> {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            estilo_normal,
        )
    )
    elementos.append(Spacer(1, 20))
    elementos.append(Paragraph("Escaneo de Puertos (Nmap)", estilo_h2))
    if hasattr(objetivo, "resultados_escaneo") and objetivo.resultados_escaneo:
        datos_puertos = [["Puerto", "Estado", "Servicio", "Versión / Producto"]]
        try:
            json_puertos = (
                objetivo.resultados_escaneo
                if isinstance(objetivo.resultados_escaneo, (list, dict))
                else json.loads(objetivo.resultados_escaneo)
            )
            todos_puertos = []
            if isinstance(json_puertos, dict):
                for ip, datos_host in json_puertos.items():
                    if not isinstance(datos_host, dict):
                        continue
                    protocolos = datos_host.get("protocolos", {})
                    if isinstance(protocolos, dict):
                        for protocolo, puertos in protocolos.items():
                            if isinstance(puertos, dict):
                                for num_puerto, info_puerto in puertos.items():
                                    if isinstance(info_puerto, dict):
                                        todos_puertos.append(
                                            {
                                                "puerto": num_puerto,
                                                "protocolo": protocolo,
                                                "info": info_puerto,
                                            }
                                        )
            if todos_puertos:
                for p in todos_puertos:
                    info = p["info"]
                    partes = [
                        info.get("producto", ""),
                        info.get("version", ""),
                        info.get("info_extra", ""),
                    ]
                    prod_ver = " ".join([parte for parte in partes if parte]).strip()
                    datos_puertos.append(
                        [
                            f"{p['puerto']}/{p['protocolo'].upper()}",
                            str(info.get("estado", "")),
                            Paragraph(str(info.get("nombre", "—")), estilo_normal),
                            Paragraph(prod_ver or "—", estilo_normal),
                        ]
                    )
                tabla_puertos = Table(datos_puertos, colWidths=[60, 60, 100, 250])
                tabla_puertos.setStyle(
                    TableStyle(
                        [
                            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
                            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                            ("FONTSIZE", (0, 0), (-1, 0), 11),
                            ("BOTTOMPADDING", (0, 0), (-1, 0), 10),
                            ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                            ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#334155")),
                            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                            ("FONTSIZE", (0, 1), (-1, -1), 10),
                            ("GRID", (0, 0), (-1, -1), 1, colors.HexColor("#cbd5e1")),
                        ]
                    )
                )
                elementos.append(tabla_puertos)
            else:
                elementos.append(
                    Paragraph(
                        "No se detectaron puertos abiertos o el formato no es el esperado.",
                        estilo_normal,
                    )
                )
        except Exception as e:
            elementos.append(
                Paragraph(f"Error parseando resultados de Nmap: {str(e)}", estilo_normal)
            )
    else:
        elementos.append(
            Paragraph(
                "No se encontraron datos para esta sección (Nmap no ejecutado o sin datos)",
                estilo_normal,
            )
        )
    elementos.append(Spacer(1, 10))
    if objetivo.tipo == "DOMINIO" or getattr(objetivo, "pila_tecnologica", None):
        elementos.append(Paragraph("Tecnologías Web Detectadas (Wappalyzer)", estilo_h2))
        if getattr(objetivo, "pila_tecnologica", None):
            datos_tec = [["Tecnología", "Versión", "Categoría"]]
            try:
                json_tec = (
                    objetivo.pila_tecnologica
                    if isinstance(objetivo.pila_tecnologica, dict)
                    else json.loads(objetivo.pila_tecnologica)
                )
                tecnologias = (
                    json_tec.get("tecnologias", [])
                    if isinstance(json_tec, dict)
                    else []
                )
                for tec in tecnologias:
                    if not isinstance(tec, dict):
                        continue
                    nombre = str(tec.get("nombre", ""))
                    version = str(tec.get("version", "") or "")
                    categorias = tec.get("categorias", [])
                    nombre_cat = (
                        categorias[0].get("nombre", "")
                        if categorias and isinstance(categorias[0], dict)
                        else ""
                    )
                    datos_tec.append([nombre, version, nombre_cat])
                if len(datos_tec) > 1:
                    datos_tec[1:] = sorted(
                        datos_tec[1:], key=lambda x: str(x[0]).lower()
                    )
                    tabla_tec = Table(datos_tec, colWidths=[140, 80, 200])
                    tabla_tec.setStyle(
                        TableStyle(
                            [
                                (
                                    "BACKGROUND",
                                    (0, 0),
                                    (-1, 0),
                                    colors.HexColor("#f8fafc"),
                                ),
                                (
                                    "TEXTCOLOR",
                                    (0, 0),
                                    (-1, 0),
                                    colors.HexColor("#0f172a"),
                                ),
                                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                                ("FONTSIZE", (0, 0), (-1, 0), 10),
                                ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
                                ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                                (
                                    "TEXTCOLOR",
                                    (0, 1),
                                    (-1, -1),
                                    colors.HexColor("#475569"),
                                ),
                                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                                ("FONTSIZE", (0, 1), (-1, -1), 9),
                                (
                                    "GRID",
                                    (0, 0),
                                    (-1, -1),
                                    0.5,
                                    colors.HexColor("#e2e8f0"),
                                ),
                                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                            ]
                        )
                    )
                    elementos.append(tabla_tec)
                else:
                    elementos.append(
                        Paragraph("No se detectaron tecnologías web.", estilo_normal)
                    )
            except Exception as e:
                elementos.append(
                    Paragraph(
                        f"Error parseando tecnologías web: {str(e)}", estilo_normal
                    )
                )
        else:
            elementos.append(
                Paragraph(
                    "No se encontraron datos para esta sección (Wappalyzer no ejecutado)",
                    estilo_normal,
                )
            )
    documento.build(elementos)
    buffer.seek(0)
    return buffer
