"""
AI-Powered Lease Generation Service - EJARI Unified Tenancy Contract Format
"""

from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv
import os
from pathlib import Path
from datetime import datetime, date
from typing import Optional, List, Dict
import asyncio
import logging

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

# EJARI Template - Official Dubai Land Department Format
EJARI_TEMPLATE = """
================================================================================
                    EJARI UNIFIED TENANCY CONTRACT
                    عقد الإيجار الموحد - إيجاري
                    Dubai Land Department | دائرة الأراضي والأملاك
================================================================================

Date / التاريخ: {contract_date}

================================================================================
                    OWNER / LESSOR INFORMATION
                    معلومات المالك / المؤجر
================================================================================

Owner's Name / اسم المالك:          {owner_name}
Lessor's Name / اسم المؤجر:         {lessor_name}
Lessor's Emirates ID / الهوية:      {lessor_emirates_id}
License No. (Company) / رقم الرخصة: {lessor_license}
Lessor's Email / البريد الإلكتروني: {lessor_email}
Lessor's Phone / رقم الهاتف:        {lessor_phone}

================================================================================
                    TENANT / LESSEE INFORMATION
                    معلومات المستأجر
================================================================================

Tenant's Name / اسم المستأجر:       {tenant_name}
Tenant's Emirates ID / الهوية:      {tenant_emirates_id}
Passport Number / رقم الجواز:       {tenant_passport}
Nationality / الجنسية:              {tenant_nationality}
License No. (Company) / رقم الرخصة: {tenant_license}
Tenant's Email / البريد الإلكتروني: {tenant_email}
Tenant's Phone / رقم الهاتف:        {tenant_phone}
Occupation / المهنة:                {tenant_occupation}
Employer / جهة العمل:               {tenant_employer}

================================================================================
                    PROPERTY INFORMATION
                    معلومات العقار
================================================================================

Property Usage / نوع الاستخدام:     {property_usage}
Property Type / نوع العقار:         {property_type}
Building Name / اسم المبنى:         {building_name}
Location / الموقع:                  {property_location}
Property Area / المساحة:            {property_area} sq.m
Bedrooms / غرف النوم:               {bedrooms}
Bathrooms / الحمامات:               {bathrooms}
Furnished / مفروش:                  {furnished}
Parking / موقف سيارات:              {parking}

================================================================================
                    CONTRACT INFORMATION
                    معلومات العقد
================================================================================

Contract Period / مدة العقد:
    From / من: {start_date}    To / إلى: {end_date}

Annual Rent / الإيجار السنوي:       AED {annual_rent}
Monthly Rent / الإيجار الشهري:      AED {monthly_rent}
Mode of Payment / طريقة السداد:     {payment_mode}
Payment Due Day / يوم الاستحقاق:    {payment_day} of each month
Contract Value / قيمة العقد:        AED {contract_value}
Security Deposit / التأمين:         AED {security_deposit}

Utilities Included / المرافق المشمولة: {utilities}

================================================================================
                    TERMS AND CONDITIONS
                    الشروط والأحكام
================================================================================

1. The tenant has inspected the premises and agreed to lease the unit on its 
   current condition.
   عاين المستأجر الوحدة موضوع الايجار ووافق على إستئجار العقار على حالته الحالية

2. Tenant undertakes to use the premises for designated purpose. Tenant has no 
   rights to transfer or relinquish the tenancy contract either with or without 
   counterpart to any party without landlord written approval. Also, tenant is 
   not allowed to sublease the premises or any part thereof to third party in 
   whole or in part unless it is legally permitted.
   يتعهد المستأجر باستعمال المأجور للغرض المخصص له، و لا يجوز للمستأجر تحويل أو 
   التنازل عن عقد الايجار للغير بمقابل أو دون مقابل دون موافقة المالك خطيا

3. The tenant undertakes not to make any amendments, modifications or addendums 
   to the premises subject of the contract without obtaining the landlord written 
   approval. Tenant shall be liable for any damages or failure due to that.
   يتعهد المستأجر بعدم إجراء أي تعديلات أو إضافات على العقار موضوع العقد دون موافقة 
   المالك الخطية، و يكون المستأجر مسؤولا عن أي أضرار أو نقص أو تلف يلحق بالعقار

4. The tenant shall be responsible for payment of all electricity, water, cooling 
   and gas charges resulting of occupying leased unit unless other condition 
   agreed in written.
   يكون المستأجر مسؤولا عن سداد كافة فواتير الكهرباء والمياه و التبريد و الغاز 
   المترتبة عن اشغاله المأجور مالم يتم الاتفاق على غير ذلك كتابيا

5. The tenant must pay the rent amount in the manner and dates agreed with the 
   landlord.
   يتعهد المستأجر بسداد مبلغ الايجار المتفق عليه في هذا العقد في التواريخ و الطريقة 
   المتفق عليها

6. The tenant fully undertakes to comply with all the regulations and instructions 
   related to the management of the property and the use of the premises and of 
   common areas such (parking, swimming pools, gymnasium, etc...).
   يلتزم المستأجر التقيد التام بالانظمة والتعليمات المتعلقة باستخدام المأجور و المنافع 
   المشتركة (كمواقف السيارات، أحواض السباحة، النادي الصحي، الخ)

7. Tenancy contract parties declare all mentioned email addresses and phone numbers 
   are correct. All formal and legal notifications will be sent to those addresses 
   in case of dispute between parties.
   يقر أطراف التعاقد بصحة العناوين وأرقام الهواتف المذكورة أعلاه، و تكون تلك العناوين 
   هي المعتمدة رسميا للإخطارات والأعلانات القضائية في حال نشوء أي نزاع بين أطراف العقد

8. The landlord undertakes to enable the tenant of the full use of the premises 
   including its facilities (swimming pool, gym, parking lot, etc) and do the 
   regular maintenance as intended unless other condition agreed in written, and 
   not to do any act that would detract from the premises benefit.
   يتعهد المؤجر بتمكين المستأجر من الانتفاع التام بالعقار للغرض المؤجر لأجله و المرافق 
   الخاصة به كما يكون مسؤولا عن أعمال الصيانة مالم يتم الاتفاق على غير ذلك

9. By signing this agreement, the "Landlord" hereby confirms and undertakes that 
   he is the current owner of the property or his legal representative under legal 
   power of attorney duly entitled by the competent authorities.
   يعتبر توقيع المؤجر على هذا العقد إقرار منه بأنه المالك الحالي للعقار أو الوكيل 
   القانوني للمالك بموجب وكالة قانونية موثقة وفق الأصول لدى الجهات المختصة

10. Any disagreement or dispute may arise from execution or interpretation of this 
    contract shall be settled by the Rental Dispute Center.
    أي خلاف أو نزاع قد ينشأ عن تنفيذ أو تفسير هذا العقد يعود البت فيه لمركز فض 
    المنازعات الإيجارية

11. This contract is subject to all provisions of Law No (26) of 2007 regulating 
    the relation between landlords and tenants in the emirate of Dubai as amended, 
    and any related legislations and regulations applied in the emirate of Dubai.
    يخضع هذا العقد لكافة أحكام القانون رقم (26) لسنة 2007 بشأن تنظيم العلاقة بين 
    مؤجري و مستأجري العقارات في إماراة دبي، وتعديلاته

12. Any additional condition will not be considered in case it conflicts with law.
    لا يعتد بأي شرط تم إضافته إلى هذا العقد في حال تعارضه مع القانون

13. In case of discrepancy occurs between Arabic and non Arabic texts with regards 
    to the interpretation of this agreement, the Arabic text shall prevail.
    في حال حدوث أي تعارض أو اختلاف في التفسير بين النص العربي والنص الأجنبي يعتمد 
    النص العربي

14. The landlord undertakes to register this tenancy contract on EJARI affiliated 
    to Dubai Land Department and provide all required documents.
    يتعهد المؤجر بتسجيل عقد الايجار في نظام إيجاري التابع لدائرة الأراضي والأملاك 
    و توفير كافة المستندات اللازمة لذلك

================================================================================
                    ADDITIONAL TERMS
                    شروط إضافية
================================================================================

{additional_terms}

================================================================================
                    KNOW YOUR RIGHTS
                    اعرف حقوقك
================================================================================

For more information about your rights and obligations as a tenant or landlord 
in Dubai, please visit:
- Rental Dispute Center: https://www.dubailand.gov.ae
- Law No. (26) of 2007 and its amendments

================================================================================
                    ATTACHMENTS FOR EJARI REGISTRATION
                    المرفقات لتسجيل إيجاري
================================================================================

Required documents:
1. Original unified tenancy contract
2. Original Emirates ID of the applicant
3. Title Deed or POA from the owner
4. Passport copy of tenant

================================================================================
                    SIGNATURES
                    التوقيعات
================================================================================

LESSOR / المؤجر:

Signature / التوقيع: _________________________________

Name / الاسم: {lessor_name}

Date / التاريخ: _________________


TENANT / المستأجر:

Signature / التوقيع: _________________________________

Name / الاسم: {tenant_name}

Date / التاريخ: _________________

================================================================================
                    FOR OFFICIAL USE ONLY
                    للاستخدام الرسمي فقط
================================================================================

Ejari Registration Number: _________________________________

Registration Date: _________________________________

Registered By: _________________________________

================================================================================
"""


class LeaseGenerationService:
    """AI-powered lease agreement generator using EJARI template"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-4o'):
        self.api_key = api_key or os.environ.get('EMERGENT_LLM_KEY', '')
        self.provider = provider
        self.model = model
    
    async def generate_lease(self, lease_data: Dict) -> str:
        """Generate a comprehensive lease agreement using EJARI template"""
        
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
        
        # Calculate annual rent
        annual_rent = monthly_rent * 12
        
        # Format payment mode
        payment_mode = "Monthly" if monthly_rent else "Annual"
        
        # Format utilities
        utilities_text = ', '.join(utilities) if utilities else 'Tenant responsibility (tenant pays all utilities)'
        
        # Build additional terms
        additional_terms_list = []
        if pets_allowed:
            additional_terms_list.append("1. Pets are allowed on the premises with prior approval.")
        else:
            additional_terms_list.append("1. No pets are allowed on the premises without written consent.")
        
        if parking_included:
            additional_terms_list.append("2. One parking space is included with this tenancy.")
        else:
            additional_terms_list.append("2. Parking is not included. Tenant to arrange separately.")
        
        if custom_terms:
            additional_terms_list.append(f"3. {custom_terms}")
        
        additional_terms = '\n'.join(additional_terms_list) if additional_terms_list else "No additional terms."
        
        # Format property area (convert sq ft to sq m if needed)
        property_area = property_info.get('area', 0)
        if property_area:
            property_area_sqm = round(property_area * 0.092903, 2)  # Convert sq ft to sq m
        else:
            property_area_sqm = "N/A"
        
        # Generate lease using template
        lease_document = EJARI_TEMPLATE.format(
            # Contract info
            contract_date=datetime.now().strftime("%d/%m/%Y"),
            
            # Owner/Lessor info
            owner_name=landlord_info.get('name', '_________________'),
            lessor_name=landlord_info.get('name', '_________________'),
            lessor_emirates_id=landlord_info.get('emirates_id', '_________________'),
            lessor_license=landlord_info.get('license_no', 'N/A'),
            lessor_email=landlord_info.get('email', '_________________'),
            lessor_phone=landlord_info.get('phone', '_________________'),
            
            # Tenant info
            tenant_name=f"{tenant_info.get('first_name', '')} {tenant_info.get('last_name', '')}".strip() or '_________________',
            tenant_emirates_id=tenant_info.get('emirates_id', '_________________'),
            tenant_passport=tenant_info.get('passport_number', '_________________'),
            tenant_nationality=tenant_info.get('nationality', '_________________'),
            tenant_license='N/A',
            tenant_email=tenant_info.get('email', '_________________'),
            tenant_phone=tenant_info.get('phone', '_________________'),
            tenant_occupation=tenant_info.get('occupation', '_________________'),
            tenant_employer=tenant_info.get('employer', '_________________'),
            
            # Property info
            property_usage='Residential',
            property_type=property_info.get('property_type', 'Apartment'),
            building_name=location.get('building', location.get('area', '_________________')),
            property_location=f"{location.get('address', '')}, {location.get('area', '')}, {location.get('city', 'Dubai')}, UAE".strip(', '),
            property_area=property_area_sqm,
            bedrooms=property_info.get('bedrooms', 'N/A'),
            bathrooms=property_info.get('bathrooms', 'N/A'),
            furnished='Yes / نعم' if furnished else 'No / لا',
            parking='Included / مشمول' if parking_included else 'Not Included / غير مشمول',
            
            # Contract terms
            start_date=start_date,
            end_date=end_date,
            annual_rent=f"{annual_rent:,.2f}",
            monthly_rent=f"{monthly_rent:,.2f}",
            payment_mode=payment_mode,
            payment_day=payment_day,
            contract_value=f"{annual_rent:,.2f}",
            security_deposit=f"{security_deposit:,.2f}",
            utilities=utilities_text,
            
            # Additional terms
            additional_terms=additional_terms
        )
        
        return lease_document
    
    def _fallback_lease(self, lease_data: Dict) -> str:
        """Fallback method - now just calls the main method synchronously"""
        import asyncio
        return asyncio.run(self.generate_lease(lease_data))


# Export instance
lease_generation_service = LeaseGenerationService()
