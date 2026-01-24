"""
Form A Dubai - PDF Generation Service
Generates NOC documents with proper formatting
"""

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_JUSTIFY
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib import colors
from datetime import datetime
from pathlib import Path
import os

# Upload directory
FORMA_UPLOAD_DIR = Path("/app/backend/uploads/forma")
FORMA_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def generate_noc_pdf(forma_data: dict) -> str:
    """
    Generate NOC (No Objection Certificate) PDF document
    
    Args:
        forma_data: Form A application data including property and owner details
    
    Returns:
        URL path to generated PDF
    """
    forma_id = forma_data.get("id", "unknown")
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"NOC_{forma_id}_{timestamp}.pdf"
    filepath = FORMA_UPLOAD_DIR / filename
    
    # Create document
    doc = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=1*inch,
        leftMargin=1*inch,
        topMargin=1*inch,
        bottomMargin=1*inch
    )
    
    # Styles
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        alignment=TA_CENTER,
        spaceAfter=30,
        textColor=colors.HexColor('#1a365d')
    )
    
    subtitle_style = ParagraphStyle(
        'Subtitle',
        parent=styles['Normal'],
        fontSize=12,
        alignment=TA_CENTER,
        spaceAfter=20,
        textColor=colors.HexColor('#4a5568')
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=14,
        spaceBefore=20,
        spaceAfter=10,
        textColor=colors.HexColor('#2d3748')
    )
    
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontSize=11,
        alignment=TA_JUSTIFY,
        spaceAfter=12,
        leading=16
    )
    
    # Content elements
    elements = []
    
    # Header
    elements.append(Paragraph("NO OBJECTION CERTIFICATE (NOC)", title_style))
    elements.append(Paragraph("For Property Marketing Authorization - Form A", subtitle_style))
    elements.append(Spacer(1, 20))
    
    # Date
    date_style = ParagraphStyle('Date', parent=styles['Normal'], alignment=TA_RIGHT)
    elements.append(Paragraph(f"Date: {datetime.now().strftime('%d %B %Y')}", date_style))
    elements.append(Spacer(1, 20))
    
    # Property Details Section
    property_details = forma_data.get("property_details", {})
    elements.append(Paragraph("PROPERTY DETAILS", heading_style))
    
    property_data = [
        ["Title Deed Number:", property_details.get("title_deed_number", "N/A")],
        ["Title Deed Year:", property_details.get("title_deed_year", "N/A")],
        ["Property Type:", property_details.get("property_type", "N/A")],
        ["Building Name:", property_details.get("building_name", "N/A")],
        ["Property Number:", property_details.get("property_number", "N/A")],
        ["Floor Number:", property_details.get("floor_number", "N/A")],
        ["Size (Sq.M):", str(property_details.get("size_sqm", "N/A"))],
        ["Freehold:", "Yes" if property_details.get("is_freehold") else "No"],
    ]
    
    property_table = Table(property_data, colWidths=[2*inch, 4*inch])
    property_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f7fafc')),
    ]))
    elements.append(property_table)
    elements.append(Spacer(1, 20))
    
    # Owner Details Section
    owner_details = forma_data.get("owner_details", {})
    elements.append(Paragraph("OWNER DETAILS", heading_style))
    
    owner_data = [
        ["Full Name:", owner_details.get("full_name", "N/A")],
        ["Emirates ID:", owner_details.get("emirates_id", "N/A")],
        ["Email:", owner_details.get("email", "N/A")],
        ["Phone:", owner_details.get("phone", "N/A")],
    ]
    
    owner_table = Table(owner_data, colWidths=[2*inch, 4*inch])
    owner_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f7fafc')),
    ]))
    elements.append(owner_table)
    elements.append(Spacer(1, 20))
    
    # Financial Details (if available)
    financial_details = forma_data.get("financial_details")
    if financial_details:
        elements.append(Paragraph("FINANCIAL TERMS", heading_style))
        
        financial_data = [
            ["Asking Price:", f"AED {financial_details.get('asking_price', 'N/A'):,.2f}" if financial_details.get('asking_price') else "N/A"],
            ["Commission:", f"{financial_details.get('commission_percentage', 'N/A')}%" if financial_details.get('commission_percentage') else "N/A"],
        ]
        
        financial_table = Table(financial_data, colWidths=[2*inch, 4*inch])
        financial_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f7fafc')),
        ]))
        elements.append(financial_table)
        elements.append(Spacer(1, 20))
    
    # Contract Details (if available)
    contract_details = forma_data.get("contract_details")
    if contract_details:
        elements.append(Paragraph("CONTRACT TERMS", heading_style))
        
        contract_data = [
            ["Start Date:", contract_details.get("contract_start_date", "N/A")],
            ["End Date:", contract_details.get("contract_end_date", "N/A")],
            ["Exclusive:", "Yes" if contract_details.get("is_exclusive") else "No"],
        ]
        
        contract_table = Table(contract_data, colWidths=[2*inch, 4*inch])
        contract_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f7fafc')),
        ]))
        elements.append(contract_table)
        elements.append(Spacer(1, 20))
    
    # Declaration Text
    elements.append(Paragraph("DECLARATION", heading_style))
    
    declaration_text = """
    I, the undersigned owner of the above-mentioned property, hereby authorize the broker to market 
    and facilitate the sale of my property in accordance with the terms specified above. I confirm that:
    
    1. I am the legal owner of the property and have full authority to sell it.
    2. The property is free from any legal disputes or encumbrances unless otherwise disclosed.
    3. All information provided is accurate and complete to the best of my knowledge.
    4. I authorize the broker to list the property on relevant platforms and conduct viewings.
    5. I agree to the commission terms specified in this agreement.
    
    This authorization is valid for the period specified above and may be terminated by either party 
    with written notice as per Dubai Land Department regulations.
    """
    
    elements.append(Paragraph(declaration_text, body_style))
    elements.append(Spacer(1, 40))
    
    # Signature Section
    elements.append(Paragraph("SIGNATURES", heading_style))
    elements.append(Spacer(1, 10))
    
    signature_data = [
        ["Owner Signature:", "", "Broker Signature:", ""],
        ["", "", "", ""],
        ["Name: " + owner_details.get("full_name", "_____________"), "", "Name: _____________", ""],
        ["Date: _____________", "", "Date: _____________", ""],
    ]
    
    signature_table = Table(signature_data, colWidths=[2.5*inch, 0.5*inch, 2.5*inch, 0.5*inch])
    signature_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 15),
        ('TOPPADDING', (0, 0), (-1, -1), 15),
        ('LINEBELOW', (0, 1), (0, 1), 1, colors.black),
        ('LINEBELOW', (2, 1), (2, 1), 1, colors.black),
    ]))
    elements.append(signature_table)
    
    # Footer
    elements.append(Spacer(1, 40))
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.gray, alignment=TA_CENTER)
    elements.append(Paragraph(
        f"Document generated by Form A Dubai | Reference: {forma_id} | Generated: {datetime.now().strftime('%d/%m/%Y %H:%M')}",
        footer_style
    ))
    
    # Build PDF
    doc.build(elements)
    
    return f"/api/uploads/forma/{filename}"


def generate_form_a_summary(forma_data: dict) -> str:
    """
    Generate a summary PDF of the Form A application
    
    Args:
        forma_data: Complete Form A application data
    
    Returns:
        URL path to generated PDF
    """
    forma_id = forma_data.get("id", "unknown")
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"FormA_Summary_{forma_id}_{timestamp}.pdf"
    filepath = FORMA_UPLOAD_DIR / filename
    
    # Create document
    doc = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=0.75*inch,
        leftMargin=0.75*inch,
        topMargin=0.75*inch,
        bottomMargin=0.75*inch
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'Title',
        parent=styles['Heading1'],
        fontSize=16,
        alignment=TA_CENTER,
        spaceAfter=20,
        textColor=colors.HexColor('#1a365d')
    )
    
    elements = []
    
    # Title
    elements.append(Paragraph("FORM A APPLICATION SUMMARY", title_style))
    elements.append(Paragraph(f"Application ID: {forma_id}", 
                             ParagraphStyle('ID', parent=styles['Normal'], alignment=TA_CENTER, textColor=colors.gray)))
    elements.append(Spacer(1, 20))
    
    # Status Badge
    status = forma_data.get("status", "Unknown")
    status_colors = {
        "draft": "#718096",
        "noc_pending": "#d69e2e",
        "ready_for_submission": "#38a169",
        "submitted_to_dld": "#3182ce",
        "awaiting_owner_approval": "#d69e2e",
        "active": "#38a169",
        "expired": "#e53e3e",
    }
    status_color = status_colors.get(status, "#718096")
    
    elements.append(Paragraph(
        f"Status: <font color='{status_color}'><b>{status.upper().replace('_', ' ')}</b></font>",
        ParagraphStyle('Status', parent=styles['Normal'], alignment=TA_CENTER, fontSize=12)
    ))
    elements.append(Spacer(1, 30))
    
    # All sections similar to NOC but more comprehensive...
    # Add activity log, documents list, etc.
    
    # Build PDF
    doc.build(elements)
    
    return f"/api/uploads/forma/{filename}"
