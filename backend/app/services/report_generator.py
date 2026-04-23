import io
import json

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.target import Target


def generate_pdf_report(target: Target) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=40,
        leftMargin=40,
        topMargin=50,
        bottomMargin=50,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle",
        parent=styles["Heading1"],
        fontSize=24,
        textColor=colors.HexColor("#4f46e5"),
        spaceAfter=20,
    )
    h2_style = ParagraphStyle(
        "H2Style",
        parent=styles["Heading2"],
        fontSize=16,
        textColor=colors.HexColor("#334155"),
        spaceBefore=20,
        spaceAfter=10,
        borderPadding=5,
    )
    normal_style = styles["Normal"]
    elements = []
    elements.append(Paragraph("Reporte de Escaneo", title_style))
    elements.append(Paragraph(f"<b>Objetivo:</b> {target.name}", normal_style))
    elements.append(Paragraph(f"<b>Dirección:</b> {target.target_value}", normal_style))
    elements.append(Paragraph(f"<b>Tipo:</b> {target.type}", normal_style))
    elements.append(Paragraph(f"<b>Estado:</b> {target.status}", normal_style))
    import datetime

    elements.append(
        Paragraph(
            f"<b>Fecha:</b> {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            normal_style,
        )
    )
    elements.append(Spacer(1, 20))
    elements.append(Paragraph("Escaneo de Puertos (Nmap)", h2_style))
    if hasattr(target, "scan_results") and target.scan_results:
        port_data = [["Puerto", "Estado", "Servicio", "Versión / Producto"]]
        try:
            ports_json = (
                target.scan_results
                if isinstance(target.scan_results, (list, dict))
                else json.loads(target.scan_results)
            )
            all_ports = []
            if isinstance(ports_json, dict):
                for ip, host_data in ports_json.items():
                    if not isinstance(host_data, dict):
                        continue
                    protocols = host_data.get("protocols", {})
                    if isinstance(protocols, dict):
                        for proto, ports in protocols.items():
                            if isinstance(ports, dict):
                                for port_num, port_info in ports.items():
                                    if isinstance(port_info, dict):
                                        all_ports.append(
                                            {
                                                "port": port_num,
                                                "proto": proto,
                                                "info": port_info,
                                            }
                                        )
            if all_ports:
                for p in all_ports:
                    info = p["info"]
                    parts = [
                        info.get("product", ""),
                        info.get("version", ""),
                        info.get("extrainfo", ""),
                    ]
                    prod_ver = " ".join([part for part in parts if part]).strip()
                    port_data.append(
                        [
                            f"{p['port']}/{p['proto'].upper()}",
                            str(info.get("state", "")),
                            Paragraph(str(info.get("name", "—")), normal_style),
                            Paragraph(prod_ver or "—", normal_style),
                        ]
                    )
                port_table = Table(port_data, colWidths=[60, 60, 100, 250])
                port_table.setStyle(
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
                elements.append(port_table)
            else:
                elements.append(
                    Paragraph(
                        "No se detectaron puertos abiertos o el formato no es el esperado.",
                        normal_style,
                    )
                )
        except Exception as e:
            elements.append(
                Paragraph(f"Error parseando resultados de Nmap: {str(e)}", normal_style)
            )
    else:
        elements.append(
            Paragraph(
                "No se encontraron datos para esta sección (Nmap no ejecutado o sin datos)",
                normal_style,
            )
        )
    elements.append(Spacer(1, 10))
    if target.type == "DOMAIN" or getattr(target, "tech_stack", None):
        elements.append(Paragraph("Tecnologías Web Detectadas (Wappalyzer)", h2_style))
        if getattr(target, "tech_stack", None):
            tech_data = [["Tecnología", "Versión", "Categoría"]]
            try:
                tech_json = (
                    target.tech_stack
                    if isinstance(target.tech_stack, dict)
                    else json.loads(target.tech_stack)
                )
                technologies = (
                    tech_json.get("technologies", [])
                    if isinstance(tech_json, dict)
                    else []
                )
                for tech in technologies:
                    if not isinstance(tech, dict):
                        continue
                    name = str(tech.get("name", ""))
                    version = str(tech.get("version", "") or "")
                    categories = tech.get("categories", [])
                    cat_name = (
                        categories[0].get("name", "")
                        if categories and isinstance(categories[0], dict)
                        else ""
                    )
                    tech_data.append([name, version, cat_name])
                if len(tech_data) > 1:
                    tech_data[1:] = sorted(
                        tech_data[1:], key=lambda x: str(x[0]).lower()
                    )
                    tech_table = Table(tech_data, colWidths=[140, 80, 200])
                    tech_table.setStyle(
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
                    elements.append(tech_table)
                else:
                    elements.append(
                        Paragraph("No se detectaron tecnologías web.", normal_style)
                    )
            except Exception as e:
                elements.append(
                    Paragraph(
                        f"Error parseando tecnologías web: {str(e)}", normal_style
                    )
                )
        else:
            elements.append(
                Paragraph(
                    "No se encontraron datos para esta sección (Wappalyzer no ejecutado)",
                    normal_style,
                )
            )
    doc.build(elements)
    buffer.seek(0)
    return buffer
