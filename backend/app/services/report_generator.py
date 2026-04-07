import io
import json
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from app.models.target import Target

def generate_pdf_report(target: Target) -> io.BytesIO:
    """
    Generates a professional PDF report containing the latest Nmap and WhatWeb data.
    Returns an io.BytesIO object suitable for a StreamingResponse.
    """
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
    
    # Custom styles
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#4f46e5'),
        spaceAfter=20,
    )
    
    h2_style = ParagraphStyle(
        'H2Style',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#334155'),
        spaceBefore=20,
        spaceAfter=10,
        borderPadding=5,
    )

    normal_style = styles['Normal']
    
    elements = []

    # 1. Header
    elements.append(Paragraph("Reporte de Escaneo", title_style))
    elements.append(Paragraph(f"<b>Objetivo:</b> {target.name}", normal_style))
    elements.append(Paragraph(f"<b>Dirección:</b> {target.target_value}", normal_style))
    elements.append(Paragraph(f"<b>Tipo:</b> {target.type}", normal_style))
    elements.append(Paragraph(f"<b>Estado:</b> {target.status}", normal_style))
    import datetime
    elements.append(Paragraph(f"<b>Fecha:</b> {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", normal_style))
    elements.append(Spacer(1, 20))

    # 2. Ports Table (Nmap)
    elements.append(Paragraph("Escaneo de Puertos (Nmap)", h2_style))
    
    if hasattr(target, 'scan_results') and target.scan_results:
        port_data = [['Puerto', 'Estado', 'Servicio', 'Versión']]
        try:
            # target.scan_results could be dict or string format
            ports_json = target.scan_results if isinstance(target.scan_results, (list, dict)) else json.loads(target.scan_results)
            
            if isinstance(ports_json, dict) and 'ports' in ports_json:
                ports_list = ports_json['ports']
            elif isinstance(ports_json, list):
                ports_list = ports_json
            else:
                ports_list = []
                
            if ports_list:
                for port in ports_list:
                    if not isinstance(port, dict):
                        continue
                    port_data.append([
                        str(port.get('portid', '')),
                        str(port.get('state', '')),
                        str(port.get('name', '')),
                        str(port.get('version', '')) or str(port.get('product', ''))
                    ])
                
                port_table = Table(port_data, colWidths=[60, 60, 100, 200])
                port_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#0f172a')),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 11),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                    ('BACKGROUND', (0, 1), (-1, -1), colors.white),
                    ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor('#334155')),
                    ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 1), (-1, -1), 10),
                    ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
                ]))
                elements.append(port_table)
            else:
                elements.append(Paragraph("No se encontraron datos para esta sección (Sin puertos abiertos)", normal_style))
                
        except Exception as e:
             elements.append(Paragraph(f"Error parseando resultados de Nmap: {str(e)}", normal_style))
    else:
        elements.append(Paragraph("No se encontraron datos para esta sección (Nmap no ejecutado o sin datos)", normal_style))

    elements.append(Spacer(1, 10))

    # 3. Web Stack Table (WhatWeb)
    if target.type == 'DOMAIN' or getattr(target, 'tech_stack', None):
        elements.append(Paragraph("Tecnologías Web Detectadas (WhatWeb)", h2_style))
        
        if getattr(target, 'tech_stack', None):
            tech_data = [['Tecnología', 'Versión', 'Detalles']]
            try:
                # Merge plugins as done in frontend
                plugins_found = {}
                tech_list = target.tech_stack if isinstance(target.tech_stack, (list, dict)) else json.loads(target.tech_stack)
                if isinstance(tech_list, dict):
                    tech_list = [tech_list]
                    
                for item in tech_list:
                    if not isinstance(item, dict): continue
                    plugins = item.get('plugins', {})
                    for p_name, p_data in plugins.items():
                        if not isinstance(p_data, dict):
                            p_data = {}
                        
                        version = ""
                        v_list = p_data.get('version', [])
                        if v_list:
                            version = str(v_list[0]) if isinstance(v_list, list) else str(v_list)
                            
                        # Build details
                        parts = []
                        if p_data.get('string'):
                            s_list = p_data['string']
                            parts.append(", ".join(map(str, s_list)) if isinstance(s_list, list) else str(s_list))
                        if p_data.get('os'):
                            o_list = p_data['os']
                            parts.append(f"OS: {', '.join(map(str, o_list)) if isinstance(o_list, list) else str(o_list)}")
                        if p_data.get('account'):
                            a_list = p_data['account']
                            parts.append(f"Cuenta: {', '.join(map(str, a_list)) if isinstance(a_list, list) else str(a_list)}")
                        
                        details = " · ".join(parts) if parts else "Detectado"
                        
                        if p_name == 'MetaGenerator' and p_data.get('string'):
                             s_list = p_data['string']
                             strs = s_list if isinstance(s_list, list) else [str(s_list)]
                             for raw_val in strs:
                                 ps = raw_val.strip().split(maxsplit=1)
                                 t_name = ps[0]
                                 t_ver = ps[1] if len(ps) > 1 else ""
                                 plugins_found[t_name] = {'name': t_name, 'version': t_ver, 'details': 'MetaGenerator'}
                             continue
                            
                        # Truncate properly
                        det_str = str(details)
                        plugins_found[p_name] = {
                            'name': str(p_name),
                            'version': version,
                            'details': det_str[:80] + '...' if len(det_str) > 80 else det_str
                        }
                
                for p in plugins_found.values():
                    tech_data.append([
                        p['name'],
                        p['version'],
                        p['details']
                    ])
                    
                if len(tech_data) > 1:
                    # Sort Alphabetically by tech name
                    tech_data[1:] = sorted(tech_data[1:], key=lambda x: str(x[0]).lower())
                    
                    tech_table = Table(tech_data, colWidths=[120, 80, 220])
                    tech_table.setStyle(TableStyle([
                        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f8fafc')),
                        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#0f172a')),
                        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                        ('FONTSIZE', (0, 0), (-1, 0), 10),
                        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
                        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
                        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor('#475569')),
                        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                        ('FONTSIZE', (0, 1), (-1, -1), 9),
                        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
                        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                    ]))
                    elements.append(tech_table)
                else:
                    elements.append(Paragraph("No se encontraron datos para esta sección (Sin plugins interesantes).", normal_style))
                
            except Exception as e:
                 elements.append(Paragraph(f"Error parseando tecnologías web: {str(e)}", normal_style))
        else:
            elements.append(Paragraph("No se encontraron datos para esta sección (WhatWeb no ejecutado o vacio)", normal_style))

    # Build the document
    doc.build(elements)
    buffer.seek(0)
    return buffer
