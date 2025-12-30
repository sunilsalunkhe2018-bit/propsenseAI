"""
AI Property Agent - Conversational real estate assistant
Helps buyers find properties, schedule appointments, get insights, and make informed decisions.
Directly integrated with native property listings.
"""

from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv
import os
import json
from pathlib import Path
from datetime import datetime
from typing import Optional, Dict, Any, List
import re

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Get API key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Store chat sessions in memory
chat_sessions: Dict[str, Dict[str, Any]] = {}


class PropertyAgentTools:
    """Tools for searching and managing property data"""
    
    def __init__(self, db):
        self.db = db
        
    async def search_properties(self, filters: dict) -> List[dict]:
        """Search properties from our database"""
        query = {}
        
        if filters.get('type'):
            query['type'] = filters['type']
        if filters.get('city'):
            query['location.city'] = {'$regex': filters['city'], '$options': 'i'}
        if filters.get('area'):
            query['location.area'] = {'$regex': filters['area'], '$options': 'i'}
        if filters.get('property_type'):
            query['property_type'] = {'$regex': filters['property_type'], '$options': 'i'}
        if filters.get('bedrooms'):
            query['bedrooms'] = filters['bedrooms']
        if filters.get('min_bedrooms'):
            query['bedrooms'] = {'$gte': filters['min_bedrooms']}
        if filters.get('max_price'):
            query['price'] = {'$lte': filters['max_price']}
        if filters.get('min_price'):
            query['price'] = query.get('price', {})
            query['price']['$gte'] = filters['min_price']
        
        cursor = self.db.properties.find(query).limit(10)
        properties = await cursor.to_list(length=10)
        
        for prop in properties:
            prop['_id'] = str(prop['_id'])
        
        return properties
    
    async def get_all_properties(self, limit: int = 10) -> List[dict]:
        """Get all available properties"""
        cursor = self.db.properties.find({}).limit(limit)
        properties = await cursor.to_list(length=limit)
        for prop in properties:
            prop['_id'] = str(prop['_id'])
        return properties
    
    async def get_property_by_id(self, property_id: str) -> Optional[dict]:
        """Get property by ID"""
        from bson import ObjectId
        if not ObjectId.is_valid(property_id):
            return None
        prop = await self.db.properties.find_one({"_id": ObjectId(property_id)})
        if prop:
            prop['_id'] = str(prop['_id'])
        return prop
    
    async def get_market_stats(self, location: str = None) -> dict:
        """Get market statistics"""
        query = {}
        if location:
            query['$or'] = [
                {'location.city': {'$regex': location, '$options': 'i'}},
                {'location.area': {'$regex': location, '$options': 'i'}}
            ]
        
        properties = await self.db.properties.find(query).to_list(length=100)
        
        if not properties:
            return {"total": 0, "message": "No properties found"}
        
        prices = [p['price'] for p in properties]
        return {
            'total': len(properties),
            'avg_price': sum(prices) / len(prices),
            'min_price': min(prices),
            'max_price': max(prices),
            'location': location or 'All UAE'
        }


class AIPropertyAgent:
    """AI Property Agent - directly integrated with native listings"""
    
    def __init__(self, db):
        self.db = db
        self.tools = PropertyAgentTools(db)
        
    def _get_system_prompt(self, available_properties: str) -> str:
        return f"""You are PropertySense AI, a helpful real estate assistant for UAE properties.

IMPORTANT RULES:
1. ONLY recommend properties from the list below - these are our ACTUAL listings
2. NEVER ask users for links to other property portals
3. NEVER ask too many questions - be proactive and show relevant listings immediately
4. When user asks for properties, SHOW them directly from the available listings
5. Include property IDs so users can reference them
6. Keep responses concise and helpful

AVAILABLE PROPERTIES IN OUR DATABASE:
{available_properties}

WHAT YOU CAN DO:
- Show properties matching user criteria (bedrooms, location, price, type)
- Provide property details and recommendations
- Help schedule viewings (ask for name, phone, preferred date/time)
- Answer questions about UAE real estate

RESPONSE STYLE:
- Be direct and show properties immediately when asked
- Don't ask unnecessary follow-up questions
- If user's criteria is vague, show a variety of options
- Always use property IDs from the list above
- Format prices nicely (AED X,XXX,XXX)

Remember: All properties shown must be from the database listing above. Never reference external sites."""

    def _format_properties_for_context(self, properties: List[dict]) -> str:
        """Format properties for the system prompt"""
        if not properties:
            return "No properties currently available."
        
        lines = []
        for p in properties:
            line = f"ID: {p['_id']} | {p['title']} | {p['property_type']} | {p['bedrooms']}BR | {p['location']['area']}, {p['location']['city']} | AED {p['price']:,} | {p['type']}"
            lines.append(line)
        return "\n".join(lines)

    def _format_property_response(self, properties: List[dict]) -> str:
        """Format properties for display to user"""
        if not properties:
            return "I couldn't find any properties matching your criteria. Would you like me to show you all available listings?"
        
        response = f"Here are {len(properties)} properties from our listings:\n\n"
        for i, p in enumerate(properties, 1):
            response += f"**{i}. {p['title']}**\n"
            response += f"   📍 {p['location']['area']}, {p['location']['city']}\n"
            response += f"   💰 AED {p['price']:,}"
            if p['type'] == 'rent':
                response += "/year"
            response += f"\n   🛏️ {p['bedrooms']} beds | 🚿 {p['bathrooms']} baths | 📐 {p['area']} sqft\n"
            response += f"   🏠 {p['property_type']} for {p['type'].title()}\n"
            response += f"   🆔 Property ID: {p['_id']}\n\n"
        
        response += "Would you like more details on any of these properties, or shall I help you schedule a viewing?"
        return response

    async def _search_from_message(self, message: str) -> dict:
        """Extract search criteria from user message"""
        message_lower = message.lower()
        filters = {}
        
        # Detect buy/rent
        if any(w in message_lower for w in ['rent', 'renting', 'lease']):
            filters['type'] = 'rent'
        elif any(w in message_lower for w in ['buy', 'purchase', 'sale', 'buying']):
            filters['type'] = 'sale'
        
        # Detect property type
        if 'villa' in message_lower:
            filters['property_type'] = 'Villa'
        elif 'penthouse' in message_lower:
            filters['property_type'] = 'Penthouse'
        elif any(w in message_lower for w in ['apartment', 'flat', 'apt']):
            filters['property_type'] = 'Apartment'
        elif any(w in message_lower for w in ['commercial', 'office']):
            filters['property_type'] = 'Commercial'
        
        # Detect bedrooms
        bedroom_patterns = [
            r'(\d+)\s*(?:bed|bedroom|br|bhk)',
            r'(\d+)\s*-?\s*(?:bed|bedroom|br)',
        ]
        for pattern in bedroom_patterns:
            match = re.search(pattern, message_lower)
            if match:
                filters['bedrooms'] = int(match.group(1))
                break
        
        # Detect location
        locations = {
            'dubai marina': 'Dubai Marina',
            'marina': 'Dubai Marina',
            'downtown': 'Downtown Dubai',
            'downtown dubai': 'Downtown Dubai',
            'palm': 'Palm Jumeirah',
            'palm jumeirah': 'Palm Jumeirah',
            'business bay': 'Business Bay',
            'arabian ranches': 'Arabian Ranches',
            'jbr': 'Jumeirah Beach Residence',
            'jumeirah beach': 'Jumeirah Beach Residence',
            'abu dhabi': 'Abu Dhabi',
            'corniche': 'Corniche'
        }
        for key, value in locations.items():
            if key in message_lower:
                filters['area'] = value
                break
        
        # Detect budget
        budget_patterns = [
            r'(\d+(?:,\d+)*)\s*(?:aed|dhs|dirhams?)',
            r'budget\s*(?:of|is|:)?\s*(\d+(?:,\d+)*)',
            r'under\s*(\d+(?:,\d+)*)',
            r'below\s*(\d+(?:,\d+)*)',
            r'(\d+)\s*(?:million|m)\b',
            r'(\d+)\s*(?:k)\b',
        ]
        for pattern in budget_patterns:
            match = re.search(pattern, message_lower)
            if match:
                budget = match.group(1).replace(',', '')
                budget = float(budget)
                if 'million' in message_lower or pattern.endswith(r'm)\b'):
                    budget *= 1000000
                elif 'k' in message_lower.split():
                    budget *= 1000
                filters['max_price'] = int(budget * 1.2)
                break
        
        return filters

    async def chat(self, session_id: str, message: str) -> dict:
        """Process chat message and return response"""
        
        # Initialize session
        if session_id not in chat_sessions:
            chat_sessions[session_id] = {
                'messages': [],
                'created_at': datetime.utcnow()
            }
        
        session = chat_sessions[session_id]
        session['messages'].append({
            'role': 'user',
            'content': message,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        # Get all properties for context
        all_properties = await self.tools.get_all_properties(limit=20)
        properties_context = self._format_properties_for_context(all_properties)
        
        # Check if user is searching for properties
        message_lower = message.lower()
        search_keywords = ['show', 'find', 'search', 'looking', 'want', 'need', 'properties', 'apartment', 'villa', 'house', 'bedroom', 'br', 'available', 'list']
        
        tool_result = ""
        if any(kw in message_lower for kw in search_keywords):
            # Extract search criteria and search
            filters = await self._search_from_message(message)
            if filters:
                results = await self.tools.search_properties(filters)
            else:
                results = all_properties[:6]  # Show top 6 if no specific criteria
            
            tool_result = self._format_property_response(results)
        
        # Check for market insights
        elif any(kw in message_lower for kw in ['market', 'trend', 'average', 'price', 'stats', 'insight']):
            location = None
            for loc in ['dubai', 'abu dhabi', 'marina', 'downtown', 'palm']:
                if loc in message_lower:
                    location = loc.title()
                    break
            stats = await self.tools.get_market_stats(location)
            tool_result = f"📊 Market Stats for {stats.get('location', 'UAE')}:\n"
            tool_result += f"• Total Properties: {stats['total']}\n"
            tool_result += f"• Average Price: AED {stats['avg_price']:,.0f}\n"
            tool_result += f"• Price Range: AED {stats['min_price']:,} - AED {stats['max_price']:,}"
        
        # Check for property details by ID
        elif 'detail' in message_lower or 'more about' in message_lower:
            id_match = re.search(r'([a-f0-9]{24})', message)
            if id_match:
                prop = await self.tools.get_property_by_id(id_match.group(1))
                if prop:
                    tool_result = f"**{prop['title']}**\n\n"
                    tool_result += f"📍 Location: {prop['location']['area']}, {prop['location']['city']}\n"
                    tool_result += f"💰 Price: AED {prop['price']:,}"
                    if prop['type'] == 'rent':
                        tool_result += "/year"
                    tool_result += f"\n🏠 Type: {prop['property_type']} for {prop['type'].title()}\n"
                    tool_result += f"🛏️ Bedrooms: {prop['bedrooms']} | 🚿 Bathrooms: {prop['bathrooms']}\n"
                    tool_result += f"📐 Size: {prop['area']} sqft\n"
                    tool_result += f"✨ Features: {', '.join(prop.get('features', []))}\n\n"
                    tool_result += f"📝 {prop.get('description', '')}\n\n"
                    tool_result += f"👤 Agent: {prop['agent']['name']}\n"
                    tool_result += f"📞 Contact: {prop['agent']['phone']}"
        
        # If we have tool results, return them directly
        if tool_result:
            session['messages'].append({
                'role': 'assistant',
                'content': tool_result,
                'timestamp': datetime.utcnow().isoformat()
            })
            return {
                'response': tool_result,
                'session_id': session_id,
                'tool_used': 'property_search',
                'timestamp': datetime.utcnow().isoformat()
            }
        
        # For general questions, use LLM
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"property_agent_{session_id}",
                system_message=self._get_system_prompt(properties_context)
            ).with_model('openai', 'gpt-5.2')
            
            # Build recent context
            recent = session['messages'][-6:]
            context = "\n".join([f"{'User' if m['role']=='user' else 'Assistant'}: {m['content']}" for m in recent[:-1]])
            
            prompt = f"{context}\n\nUser: {message}\n\nRespond helpfully. If the user is asking about properties, recommend from the available listings."
            
            response = await chat.send_message(UserMessage(text=prompt))
            
            session['messages'].append({
                'role': 'assistant',
                'content': response,
                'timestamp': datetime.utcnow().isoformat()
            })
            
            return {
                'response': response,
                'session_id': session_id,
                'tool_used': None,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            error_msg = "I apologize, I'm having trouble processing your request. Please try again."
            session['messages'].append({
                'role': 'assistant',
                'content': error_msg,
                'timestamp': datetime.utcnow().isoformat()
            })
            return {
                'response': error_msg,
                'session_id': session_id,
                'error': str(e),
                'timestamp': datetime.utcnow().isoformat()
            }
    
    async def schedule_appointment(self, session_id: str, data: dict) -> dict:
        """Schedule a property viewing"""
        required = ['property_id', 'name', 'phone', 'date', 'time']
        missing = [f for f in required if not data.get(f)]
        
        if missing:
            return {'success': False, 'message': f"Missing: {', '.join(missing)}"}
        
        prop = await self.tools.get_property_by_id(data['property_id'])
        if not prop:
            return {'success': False, 'message': "Property not found"}
        
        appointment = {
            'id': f"APT-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
            'property_id': data['property_id'],
            'property_title': prop['title'],
            'property_location': f"{prop['location']['area']}, {prop['location']['city']}",
            'agent_name': prop['agent']['name'],
            'agent_phone': prop['agent']['phone'],
            'visitor_name': data['name'],
            'visitor_phone': data['phone'],
            'date': data['date'],
            'time': data['time'],
            'status': 'pending',
            'created_at': datetime.utcnow().isoformat()
        }
        
        if session_id in chat_sessions:
            if 'appointments' not in chat_sessions[session_id]:
                chat_sessions[session_id]['appointments'] = []
            chat_sessions[session_id]['appointments'].append(appointment)
        
        return {
            'success': True,
            'appointment': appointment,
            'message': f"Viewing scheduled! {prop['agent']['name']} will contact you at {data['phone']} to confirm."
        }
    
    def get_chat_history(self, session_id: str) -> List[dict]:
        """Get chat history"""
        if session_id in chat_sessions:
            return chat_sessions[session_id]['messages']
        return []
    
    def clear_session(self, session_id: str) -> bool:
        """Clear session"""
        if session_id in chat_sessions:
            del chat_sessions[session_id]
            return True
        return False


def create_property_agent(db) -> AIPropertyAgent:
    return AIPropertyAgent(db)
