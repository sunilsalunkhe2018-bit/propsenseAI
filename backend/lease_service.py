"""
AI-Powered Lease Generation Service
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


class LeaseGenerationService:
    """AI-powered lease agreement generator"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-4o'):
        self.api_key = api_key or os.environ.get('EMERGENT_LLM_KEY', '')
        self.provider = provider
        self.model = model  # Using gpt-4o for faster response
    
    async def generate_lease(self, lease_data: Dict) -> str:
        """Generate a comprehensive lease agreement using AI"""
        
        # Check if API key is available
        if not self.api_key:
            logger.warning("EMERGENT_LLM_KEY not found, using fallback lease template")
            return self._fallback_lease(lease_data)
        
        # Extract data
        property_info = lease_data.get('property', {})
        tenant_info = lease_data.get('tenant', {})
        landlord_info = lease_data.get('landlord', {})
        
        start_date = lease_data.get('start_date')
        end_date = lease_data.get('end_date')
        monthly_rent = lease_data.get('monthly_rent', 0)
        security_deposit = lease_data.get('security_deposit', 0)
        payment_day = lease_data.get('payment_day', 1)
        utilities = lease_data.get('utilities_included', [])
        pets_allowed = lease_data.get('pets_allowed', False)
        parking_included = lease_data.get('parking_included', False)
        furnished = lease_data.get('furnished', False)
        custom_terms = lease_data.get('custom_terms', '')
        
        prompt = f"""Generate a complete UAE Residential Lease Agreement with the following details:

**PARTIES:**
- Landlord: {landlord_info.get('name', 'N/A')}
- Landlord Email: {landlord_info.get('email', 'N/A')}
- Landlord Phone: {landlord_info.get('phone', 'N/A')}
- Tenant: {tenant_info.get('first_name', '')} {tenant_info.get('last_name', '')}
- Tenant Email: {tenant_info.get('email', 'N/A')}
- Tenant Phone: {tenant_info.get('phone', 'N/A')}
- Tenant Emirates ID: {tenant_info.get('emirates_id', 'N/A')}
- Tenant Passport: {tenant_info.get('passport_number', 'N/A')}

**PROPERTY:**
- Address: {property_info.get('location', {}).get('address', '')}, {property_info.get('location', {}).get('area', '')}, {property_info.get('location', {}).get('city', 'Dubai')}
- Property Type: {property_info.get('property_type', 'Apartment')}
- Bedrooms: {property_info.get('bedrooms', 'N/A')}
- Bathrooms: {property_info.get('bathrooms', 'N/A')}
- Area: {property_info.get('area', 'N/A')} sq ft
- Furnished: {'Yes' if furnished else 'No'}

**LEASE TERMS:**
- Start Date: {start_date}
- End Date: {end_date}
- Monthly Rent: AED {monthly_rent:,.2f}
- Security Deposit: AED {security_deposit:,.2f}
- Payment Due Day: {payment_day}th of each month
- Utilities Included: {', '.join(utilities) if utilities else 'None (tenant responsibility)'}
- Parking Included: {'Yes' if parking_included else 'No'}
- Pets Allowed: {'Yes' if pets_allowed else 'No'}

**CUSTOM TERMS:**
{custom_terms if custom_terms else 'None'}

**REQUIREMENTS:**
1. Include all standard UAE tenancy contract clauses
2. Include sections for: Definitions, Term, Rent Payment, Security Deposit, Maintenance, Utilities, Use of Premises, Insurance, Termination, Governing Law
3. Add clauses for EJARI registration requirement
4. Include signature blocks for both Landlord and Tenant with date fields
5. Use proper legal formatting with numbered sections and subsections
6. Make it comprehensive but readable

Generate the complete lease agreement text:"""
        
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"lease_{datetime.now().strftime('%Y%m%d%H%M%S')}",
                system_message="""You are an expert legal document generator specializing in UAE residential lease agreements.
                Generate professional, comprehensive, and legally-sound lease agreements that comply with UAE rental laws.
                Use clear, formal language and include all standard clauses required for a valid tenancy contract in the UAE.
                Format the document with proper sections, numbering, and legal terminology."""
            ).with_model(self.provider, self.model)
            
            # Add timeout to prevent hanging
            response = await asyncio.wait_for(
                chat.send_message(UserMessage(text=prompt)),
                timeout=60.0  # 60 second timeout
            )
            lease_text = response.strip()
            
            # Clean up any markdown formatting
            if lease_text.startswith('```'):
                lease_text = lease_text.split('```')[1]
                if lease_text.startswith('markdown') or lease_text.startswith('text'):
                    lease_text = '\n'.join(lease_text.split('\n')[1:])
            
            return lease_text
            
        except asyncio.TimeoutError:
            logger.error("Lease generation timed out after 60 seconds")
            return self._fallback_lease(lease_data)
        except Exception as e:
            logger.error(f"Lease generation error: {str(e)}")
            return self._fallback_lease(lease_data)
        custom_terms = lease_data.get('custom_terms', '')
        
        prompt = f"""Generate a complete UAE Residential Lease Agreement with the following details:

**PARTIES:**
- Landlord: {landlord_info.get('name', 'N/A')}
- Landlord Email: {landlord_info.get('email', 'N/A')}
- Landlord Phone: {landlord_info.get('phone', 'N/A')}
- Tenant: {tenant_info.get('first_name', '')} {tenant_info.get('last_name', '')}
- Tenant Email: {tenant_info.get('email', 'N/A')}
- Tenant Phone: {tenant_info.get('phone', 'N/A')}
- Tenant Emirates ID: {tenant_info.get('emirates_id', 'N/A')}
- Tenant Passport: {tenant_info.get('passport_number', 'N/A')}

**PROPERTY:**
- Address: {property_info.get('location', {}).get('address', '')}, {property_info.get('location', {}).get('area', '')}, {property_info.get('location', {}).get('city', 'Dubai')}
- Property Type: {property_info.get('property_type', 'Apartment')}
- Bedrooms: {property_info.get('bedrooms', 'N/A')}
- Bathrooms: {property_info.get('bathrooms', 'N/A')}
- Area: {property_info.get('area', 'N/A')} sq ft
- Furnished: {'Yes' if furnished else 'No'}

**LEASE TERMS:**
- Start Date: {start_date}
- End Date: {end_date}
- Monthly Rent: AED {monthly_rent:,.2f}
- Security Deposit: AED {security_deposit:,.2f}
- Payment Due Day: {payment_day}th of each month
- Utilities Included: {', '.join(utilities) if utilities else 'None (tenant responsibility)'}
- Parking Included: {'Yes' if parking_included else 'No'}
- Pets Allowed: {'Yes' if pets_allowed else 'No'}

**CUSTOM TERMS:**
{custom_terms if custom_terms else 'None'}

**REQUIREMENTS:**
1. Include all standard UAE tenancy contract clauses
2. Include sections for: Definitions, Term, Rent Payment, Security Deposit, Maintenance, Utilities, Use of Premises, Insurance, Termination, Governing Law
3. Add clauses for EJARI registration requirement
4. Include signature blocks for both Landlord and Tenant with date fields
5. Use proper legal formatting with numbered sections and subsections
6. Make it comprehensive but readable

Generate the complete lease agreement text:"""
        
        try:
            # Add timeout to prevent hanging
            response = await asyncio.wait_for(
                chat.send_message(UserMessage(text=prompt)),
                timeout=60.0  # 60 second timeout
            )
            lease_text = response.strip()
            
            # Clean up any markdown formatting
            if lease_text.startswith('```'):
                lease_text = lease_text.split('```')[1]
                if lease_text.startswith('markdown') or lease_text.startswith('text'):
                    lease_text = '\n'.join(lease_text.split('\n')[1:])
            
            return lease_text
            
        except asyncio.TimeoutError:
            logger.error("Lease generation timed out after 60 seconds")
            return self._fallback_lease(lease_data)
        except Exception as e:
            logger.error(f"Lease generation error: {str(e)}")
            return self._fallback_lease(lease_data)
    
    def _fallback_lease(self, lease_data: Dict) -> str:
        """Generate a basic lease if AI fails"""
        property_info = lease_data.get('property', {})
        tenant_info = lease_data.get('tenant', {})
        landlord_info = lease_data.get('landlord', {})
        
        return f"""RESIDENTIAL LEASE AGREEMENT

This Residential Lease Agreement ("Agreement") is entered into as of {lease_data.get('start_date')}.

PARTIES:

LANDLORD: {landlord_info.get('name', '_________________')}
Email: {landlord_info.get('email', '_________________')}
Phone: {landlord_info.get('phone', '_________________')}

TENANT: {tenant_info.get('first_name', '')} {tenant_info.get('last_name', '')}
Email: {tenant_info.get('email', '_________________')}
Phone: {tenant_info.get('phone', '_________________')}

PROPERTY:
Address: {property_info.get('location', {}).get('address', '')}, {property_info.get('location', {}).get('area', '')}, {property_info.get('location', {}).get('city', 'Dubai')}, UAE
Type: {property_info.get('property_type', 'Residential Unit')}

TERMS:
1. LEASE TERM: From {lease_data.get('start_date')} to {lease_data.get('end_date')}
2. MONTHLY RENT: AED {lease_data.get('monthly_rent', 0):,.2f}, due on the {lease_data.get('payment_day', 1)}th of each month
3. SECURITY DEPOSIT: AED {lease_data.get('security_deposit', 0):,.2f}
4. UTILITIES: {'Included: ' + ', '.join(lease_data.get('utilities_included', [])) if lease_data.get('utilities_included') else 'Tenant responsibility'}

GENERAL TERMS:
- Tenant shall use the premises solely for residential purposes
- Tenant shall maintain the property in good condition
- Landlord shall be responsible for major structural repairs
- This agreement shall be registered with EJARI
- UAE law governs this agreement

SIGNATURES:

Landlord: ___________________________ Date: _______________

Tenant: ___________________________ Date: _______________
"""


# Export instance
lease_generation_service = LeaseGenerationService()
