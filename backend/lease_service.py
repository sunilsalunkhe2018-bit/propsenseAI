"""
AI-Powered Lease Generation Service - EJARI Unified Tenancy Contract Format
Generates printable HTML format similar to official Dubai Land Department template
"""

from dotenv import load_dotenv
import os
from pathlib import Path
from datetime import datetime, date
from typing import Optional, List, Dict
import logging

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)


def generate_ejari_html(lease_data: Dict, landlord_signature: str = None, tenant_signature: str = None) -> str:
    """Generate printable HTML EJARI contract"""
    
    # Extract data
    property_info = lease_data.get('property', {})
    tenant_info = lease_data.get('tenant', {})
    landlord_info = lease_data.get('landlord', {})
    location = property_info.get('location', {})
    
    start_date = lease_data.get('start_date', '')
    end_date = lease_data.get('end_date', '')
    monthly_rent = lease_data.get('monthly_rent', 0)
    security_deposit = lease_data.get('security_deposit', 0)
    payment_day = lease_data.get('payment_day', 1)
    utilities = lease_data.get('utilities_included', [])
    pets_allowed = lease_data.get('pets_allowed', False)
    parking_included = lease_data.get('parking_included', False)
    furnished = lease_data.get('furnished', False)
    custom_terms = lease_data.get('custom_terms', '')
    
    # Calculate values
    annual_rent = monthly_rent * 12
    property_area = property_info.get('area', 0)
    property_area_sqm = round(property_area * 0.092903, 2) if property_area else "N/A"
    utilities_text = ', '.join(utilities) if utilities else 'Tenant responsibility'
    
    # Format tenant name
    tenant_name = f"{tenant_info.get('first_name', '')} {tenant_info.get('last_name', '')}".strip() or '_________________'
    
    # Build additional terms
    additional_terms = []
    if pets_allowed:
        additional_terms.append("Pets are allowed on the premises with prior written approval from the landlord.")
    else:
        additional_terms.append("No pets are allowed on the premises without written consent from the landlord.")
    
    if parking_included:
        additional_terms.append("One designated parking space is included with this tenancy agreement.")
    
    if custom_terms:
        additional_terms.append(custom_terms)
    
    additional_terms_html = "".join([f"<li>{term}</li>" for term in additional_terms]) if additional_terms else "<li>No additional terms.</li>"
    
    # Signature images or placeholders
    landlord_sig_html = f'<img src="{landlord_signature}" alt="Landlord Signature" style="max-height: 60px; max-width: 200px;">' if landlord_signature else '<div class="signature-line"></div>'
    tenant_sig_html = f'<img src="{tenant_signature}" alt="Tenant Signature" style="max-height: 60px; max-width: 200px;">' if tenant_signature else '<div class="signature-line"></div>'
    
    landlord_signed_text = "✓ Signed" if landlord_signature else "Awaiting Signature"
    tenant_signed_text = "✓ Signed" if tenant_signature else "Awaiting Signature"

    html = f"""
<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EJARI Unified Tenancy Contract</title>
    <style>
        @media print {{
            body {{ margin: 0; padding: 15mm; }}
            .no-print {{ display: none !important; }}
            .page-break {{ page-break-before: always; }}
        }}
        
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            font-size: 11pt;
            line-height: 1.4;
            color: #333;
            background: #fff;
            padding: 20px;
        }}
        
        .contract {{
            max-width: 800px;
            margin: 0 auto;
            background: #fff;
        }}
        
        .header {{
            text-align: center;
            border-bottom: 3px solid #0a4d68;
            padding-bottom: 20px;
            margin-bottom: 20px;
        }}
        
        .header-logo {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }}
        
        .logo-left, .logo-right {{
            width: 120px;
            text-align: center;
        }}
        
        .logo-text {{
            font-size: 10px;
            color: #666;
        }}
        
        .header h1 {{
            color: #0a4d68;
            font-size: 22pt;
            margin-bottom: 5px;
        }}
        
        .header h2 {{
            color: #0a4d68;
            font-size: 18pt;
            font-weight: normal;
            direction: rtl;
        }}
        
        .header-subtitle {{
            color: #666;
            font-size: 10pt;
            margin-top: 10px;
        }}
        
        .contract-date {{
            text-align: right;
            margin-bottom: 15px;
            font-size: 10pt;
        }}
        
        .section {{
            margin-bottom: 20px;
            border: 1px solid #ddd;
            border-radius: 5px;
            overflow: hidden;
        }}
        
        .section-header {{
            background: linear-gradient(135deg, #0a4d68 0%, #147a9e 100%);
            color: white;
            padding: 10px 15px;
            font-weight: bold;
            display: flex;
            justify-content: space-between;
        }}
        
        .section-header-en {{
            font-size: 11pt;
        }}
        
        .section-header-ar {{
            font-size: 11pt;
            direction: rtl;
        }}
        
        .section-content {{
            padding: 15px;
            background: #fafafa;
        }}
        
        .info-grid {{
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
        }}
        
        .info-row {{
            display: flex;
            border-bottom: 1px dotted #ccc;
            padding: 5px 0;
        }}
        
        .info-label {{
            width: 45%;
            color: #666;
            font-size: 9pt;
        }}
        
        .info-value {{
            width: 55%;
            font-weight: 500;
        }}
        
        .info-row-full {{
            grid-column: span 2;
        }}
        
        .terms-list {{
            counter-reset: term-counter;
            list-style: none;
            padding: 0;
        }}
        
        .terms-list li {{
            counter-increment: term-counter;
            margin-bottom: 15px;
            padding-left: 35px;
            position: relative;
        }}
        
        .terms-list li::before {{
            content: counter(term-counter) ".";
            position: absolute;
            left: 0;
            font-weight: bold;
            color: #0a4d68;
            width: 25px;
        }}
        
        .term-en {{
            margin-bottom: 8px;
            text-align: justify;
        }}
        
        .term-ar {{
            direction: rtl;
            text-align: justify;
            color: #555;
            font-size: 10pt;
            background: #f5f5f5;
            padding: 8px;
            border-radius: 3px;
        }}
        
        .signatures {{
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-top: 30px;
        }}
        
        .signature-block {{
            border: 2px solid #0a4d68;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
        }}
        
        .signature-title {{
            font-weight: bold;
            color: #0a4d68;
            margin-bottom: 15px;
            font-size: 12pt;
        }}
        
        .signature-line {{
            border-bottom: 2px solid #333;
            height: 60px;
            margin: 15px auto;
            width: 80%;
        }}
        
        .signature-name {{
            font-size: 10pt;
            color: #666;
            margin-top: 10px;
        }}
        
        .signature-date {{
            font-size: 9pt;
            color: #999;
            margin-top: 5px;
        }}
        
        .signature-status {{
            font-size: 9pt;
            padding: 3px 10px;
            border-radius: 3px;
            display: inline-block;
            margin-top: 10px;
        }}
        
        .signature-status.signed {{
            background: #d4edda;
            color: #155724;
        }}
        
        .signature-status.pending {{
            background: #fff3cd;
            color: #856404;
        }}
        
        .footer {{
            margin-top: 30px;
            padding-top: 20px;
            border-top: 2px solid #0a4d68;
            text-align: center;
        }}
        
        .footer-text {{
            font-size: 9pt;
            color: #666;
        }}
        
        .ejari-box {{
            border: 2px dashed #0a4d68;
            padding: 15px;
            margin-top: 20px;
            background: #f0f8ff;
        }}
        
        .ejari-box h4 {{
            color: #0a4d68;
            margin-bottom: 10px;
        }}
        
        .checkbox-row {{
            display: flex;
            align-items: center;
            gap: 10px;
            margin: 5px 0;
        }}
        
        .checkbox {{
            width: 15px;
            height: 15px;
            border: 1px solid #333;
            display: inline-block;
        }}
        
        .checkbox.checked {{
            background: #0a4d68;
            position: relative;
        }}
        
        .checkbox.checked::after {{
            content: "✓";
            color: white;
            font-size: 10px;
            position: absolute;
            top: -2px;
            left: 2px;
        }}
    </style>
</head>
<body>
    <div class="contract">
        <!-- Header -->
        <div class="header">
            <div class="header-logo">
                <div class="logo-left">
                    <div class="logo-text">Dubai Land Department<br>دائرة الأراضي والأملاك</div>
                </div>
                <div style="text-align: center; flex: 1;">
                    <h1>EJARI UNIFIED TENANCY CONTRACT</h1>
                    <h2>عقد الإيجار الموحد - إيجاري</h2>
                </div>
                <div class="logo-right">
                    <div class="logo-text">Real Estate Regulatory Agency<br>مؤسسة التنظيم العقاري</div>
                </div>
            </div>
            <div class="header-subtitle">Official Tenancy Contract as per Law No. (26) of 2007</div>
        </div>
        
        <div class="contract-date">
            <strong>Date / التاريخ:</strong> {datetime.now().strftime("%d/%m/%Y")}
        </div>

        <!-- Owner/Lessor Information -->
        <div class="section">
            <div class="section-header">
                <span class="section-header-en">OWNER / LESSOR INFORMATION</span>
                <span class="section-header-ar">معلومات المالك / المؤجر</span>
            </div>
            <div class="section-content">
                <div class="info-grid">
                    <div class="info-row">
                        <span class="info-label">Owner's Name / اسم المالك</span>
                        <span class="info-value">{landlord_info.get('name', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Emirates ID / الهوية</span>
                        <span class="info-value">{landlord_info.get('emirates_id', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Email / البريد الإلكتروني</span>
                        <span class="info-value">{landlord_info.get('email', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Phone / رقم الهاتف</span>
                        <span class="info-value">{landlord_info.get('phone', '_________________')}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Tenant/Lessee Information -->
        <div class="section">
            <div class="section-header">
                <span class="section-header-en">TENANT / LESSEE INFORMATION</span>
                <span class="section-header-ar">معلومات المستأجر</span>
            </div>
            <div class="section-content">
                <div class="info-grid">
                    <div class="info-row">
                        <span class="info-label">Tenant's Name / اسم المستأجر</span>
                        <span class="info-value">{tenant_name}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Emirates ID / الهوية</span>
                        <span class="info-value">{tenant_info.get('emirates_id', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Passport No. / رقم الجواز</span>
                        <span class="info-value">{tenant_info.get('passport_number', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Nationality / الجنسية</span>
                        <span class="info-value">{tenant_info.get('nationality', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Email / البريد الإلكتروني</span>
                        <span class="info-value">{tenant_info.get('email', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Phone / رقم الهاتف</span>
                        <span class="info-value">{tenant_info.get('phone', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Occupation / المهنة</span>
                        <span class="info-value">{tenant_info.get('occupation', '_________________')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Employer / جهة العمل</span>
                        <span class="info-value">{tenant_info.get('employer', '_________________')}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Property Information -->
        <div class="section">
            <div class="section-header">
                <span class="section-header-en">PROPERTY INFORMATION</span>
                <span class="section-header-ar">معلومات العقار</span>
            </div>
            <div class="section-content">
                <div class="info-grid">
                    <div class="info-row">
                        <span class="info-label">Property Usage / نوع الاستخدام</span>
                        <span class="info-value">
                            <span class="checkbox {'checked' if True else ''}"></span> Residential
                        </span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Property Type / نوع العقار</span>
                        <span class="info-value">{property_info.get('property_type', 'Apartment')}</span>
                    </div>
                    <div class="info-row info-row-full">
                        <span class="info-label">Location / الموقع</span>
                        <span class="info-value">{location.get('address', '')}, {location.get('area', '')}, {location.get('city', 'Dubai')}, UAE</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Building Name / اسم المبنى</span>
                        <span class="info-value">{location.get('building', location.get('area', '_________________'))}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Property Area / المساحة</span>
                        <span class="info-value">{property_area_sqm} sq.m</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Bedrooms / غرف النوم</span>
                        <span class="info-value">{property_info.get('bedrooms', 'N/A')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Bathrooms / الحمامات</span>
                        <span class="info-value">{property_info.get('bathrooms', 'N/A')}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Furnished / مفروش</span>
                        <span class="info-value">{'Yes / نعم' if furnished else 'No / لا'}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Parking / موقف سيارات</span>
                        <span class="info-value">{'Included / مشمول' if parking_included else 'Not Included / غير مشمول'}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Contract Information -->
        <div class="section">
            <div class="section-header">
                <span class="section-header-en">CONTRACT INFORMATION</span>
                <span class="section-header-ar">معلومات العقد</span>
            </div>
            <div class="section-content">
                <div class="info-grid">
                    <div class="info-row">
                        <span class="info-label">Contract Period From / من</span>
                        <span class="info-value">{start_date}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Contract Period To / إلى</span>
                        <span class="info-value">{end_date}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Annual Rent / الإيجار السنوي</span>
                        <span class="info-value">AED {annual_rent:,.2f}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Monthly Rent / الإيجار الشهري</span>
                        <span class="info-value">AED {monthly_rent:,.2f}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Payment Due Day / يوم الاستحقاق</span>
                        <span class="info-value">{payment_day} of each month</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Security Deposit / التأمين</span>
                        <span class="info-value">AED {security_deposit:,.2f}</span>
                    </div>
                    <div class="info-row info-row-full">
                        <span class="info-label">Utilities Included / المرافق المشمولة</span>
                        <span class="info-value">{utilities_text}</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="page-break"></div>

        <!-- Terms and Conditions -->
        <div class="section">
            <div class="section-header">
                <span class="section-header-en">TERMS AND CONDITIONS</span>
                <span class="section-header-ar">الشروط والأحكام</span>
            </div>
            <div class="section-content">
                <ol class="terms-list">
                    <li>
                        <div class="term-en">The tenant has inspected the premises and agreed to lease the unit on its current condition.</div>
                        <div class="term-ar">عاين المستأجر الوحدة موضوع الايجار ووافق على إستئجار العقار على حالته الحالية</div>
                    </li>
                    <li>
                        <div class="term-en">Tenant undertakes to use the premises for designated purpose. Tenant has no rights to transfer or relinquish the tenancy contract either with or without counterpart to any party without landlord written approval. Also, tenant is not allowed to sublease the premises or any part thereof to third party in whole or in part unless it is legally permitted.</div>
                        <div class="term-ar">يتعهد المستأجر باستعمال المأجور للغرض المخصص له، و لا يجوز للمستأجر تحويل أو التنازل عن عقد الايجار للغير بمقابل أو دون مقابل دون موافقة المالك خطيا</div>
                    </li>
                    <li>
                        <div class="term-en">The tenant undertakes not to make any amendments, modifications or addendums to the premises subject of the contract without obtaining the landlord written approval. Tenant shall be liable for any damages or failure due to that.</div>
                        <div class="term-ar">يتعهد المستأجر بعدم إجراء أي تعديلات أو إضافات على العقار موضوع العقد دون موافقة المالك الخطية</div>
                    </li>
                    <li>
                        <div class="term-en">The tenant shall be responsible for payment of all electricity, water, cooling and gas charges resulting of occupying leased unit unless other condition agreed in written.</div>
                        <div class="term-ar">يكون المستأجر مسؤولا عن سداد كافة فواتير الكهرباء والمياه و التبريد و الغاز المترتبة عن اشغاله المأجور</div>
                    </li>
                    <li>
                        <div class="term-en">The tenant must pay the rent amount in the manner and dates agreed with the landlord.</div>
                        <div class="term-ar">يتعهد المستأجر بسداد مبلغ الايجار المتفق عليه في التواريخ و الطريقة المتفق عليها</div>
                    </li>
                    <li>
                        <div class="term-en">The tenant fully undertakes to comply with all the regulations and instructions related to the management of the property and the use of common areas (parking, swimming pools, gymnasium, etc.).</div>
                        <div class="term-ar">يلتزم المستأجر التقيد التام بالانظمة والتعليمات المتعلقة باستخدام المأجور و المنافع المشتركة</div>
                    </li>
                    <li>
                        <div class="term-en">Tenancy contract parties declare all mentioned email addresses and phone numbers are correct. All formal and legal notifications will be sent to those addresses in case of dispute.</div>
                        <div class="term-ar">يقر أطراف التعاقد بصحة العناوين وأرقام الهواتف المذكورة أعلاه</div>
                    </li>
                    <li>
                        <div class="term-en">The landlord undertakes to enable the tenant full use of the premises including facilities and perform regular maintenance unless otherwise agreed.</div>
                        <div class="term-ar">يتعهد المؤجر بتمكين المستأجر من الانتفاع التام بالعقار و المرافق الخاصة به</div>
                    </li>
                    <li>
                        <div class="term-en">By signing this agreement, the Landlord confirms being the current owner or legal representative with proper power of attorney.</div>
                        <div class="term-ar">يعتبر توقيع المؤجر على هذا العقد إقرار منه بأنه المالك الحالي للعقار أو الوكيل القانوني</div>
                    </li>
                    <li>
                        <div class="term-en">Any disagreement or dispute shall be settled by the Rental Dispute Center.</div>
                        <div class="term-ar">أي خلاف أو نزاع يعود البت فيه لمركز فض المنازعات الإيجارية</div>
                    </li>
                    <li>
                        <div class="term-en">This contract is subject to Law No (26) of 2007 regulating landlord-tenant relations in Dubai.</div>
                        <div class="term-ar">يخضع هذا العقد لأحكام القانون رقم (26) لسنة 2007</div>
                    </li>
                    <li>
                        <div class="term-en">The landlord undertakes to register this tenancy contract on EJARI.</div>
                        <div class="term-ar">يتعهد المؤجر بتسجيل عقد الايجار في نظام إيجاري</div>
                    </li>
                </ol>
            </div>
        </div>

        <!-- Additional Terms -->
        <div class="section">
            <div class="section-header">
                <span class="section-header-en">ADDITIONAL TERMS</span>
                <span class="section-header-ar">شروط إضافية</span>
            </div>
            <div class="section-content">
                <ol>
                    {additional_terms_html}
                </ol>
            </div>
        </div>

        <!-- Signatures -->
        <div class="signatures">
            <div class="signature-block">
                <div class="signature-title">LESSOR / المؤجر</div>
                {landlord_sig_html}
                <div class="signature-name">
                    <strong>Name:</strong> {landlord_info.get('name', '_________________')}
                </div>
                <div class="signature-date">Date: _________________</div>
                <span class="signature-status {'signed' if landlord_signature else 'pending'}">{landlord_signed_text}</span>
            </div>
            
            <div class="signature-block">
                <div class="signature-title">TENANT / المستأجر</div>
                {tenant_sig_html}
                <div class="signature-name">
                    <strong>Name:</strong> {tenant_name}
                </div>
                <div class="signature-date">Date: _________________</div>
                <span class="signature-status {'signed' if tenant_signature else 'pending'}">{tenant_signed_text}</span>
            </div>
        </div>

        <!-- EJARI Registration Box -->
        <div class="ejari-box">
            <h4>FOR OFFICIAL USE - EJARI REGISTRATION / للاستخدام الرسمي - تسجيل إيجاري</h4>
            <div class="info-grid" style="margin-top: 10px;">
                <div class="info-row">
                    <span class="info-label">Ejari Registration Number</span>
                    <span class="info-value">_________________________________</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Registration Date</span>
                    <span class="info-value">_________________________________</span>
                </div>
            </div>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p class="footer-text">
                This document was generated through PropertySense AI in compliance with Dubai Land Department EJARI requirements.<br>
                For disputes, contact: Rental Dispute Center | www.dubailand.gov.ae
            </p>
        </div>
    </div>

    <script>
        // Auto-print functionality (optional)
        // window.onload = function() {{ window.print(); }}
    </script>
</body>
</html>
"""
    return html


class LeaseGenerationService:
    """AI-powered lease agreement generator using EJARI template"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-4o'):
        self.api_key = api_key or os.environ.get('EMERGENT_LLM_KEY', '')
        self.provider = provider
        self.model = model
    
    async def generate_lease(self, lease_data: Dict, landlord_signature: str = None, tenant_signature: str = None) -> str:
        """Generate a comprehensive lease agreement using EJARI HTML template"""
        return generate_ejari_html(lease_data, landlord_signature, tenant_signature)
    
    def generate_lease_sync(self, lease_data: Dict, landlord_signature: str = None, tenant_signature: str = None) -> str:
        """Synchronous version for use in non-async contexts"""
        return generate_ejari_html(lease_data, landlord_signature, tenant_signature)


# Export instance
lease_generation_service = LeaseGenerationService()
