"""
AI Property Agent - Conversational real estate assistant
Engages users to understand their requirements before showing property listings.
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

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'https://smartprop-finder-2.preview.emergentagent.com')

# Store chat sessions
chat_sessions: Dict[str, Dict[str, Any]] = {}


class PropertyAgentTools:
    """Tools for property data access"""
    
    def __init__(self, db):
        self.db = db
        
    async def search_properties(self, filters: dict) -> List[dict]:
        """Search properties from database"""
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
    """AI Property Agent with conversational flow"""
    
    def __init__(self, db):
        self.db = db
        self.tools = PropertyAgentTools(db)
        
    def _get_system_prompt(self) -> str:
        return """You are PropertySense AI, a friendly and professional real estate assistant for UAE properties.

YOUR CONVERSATION STYLE:
1. Be warm, helpful, and conversational
2. Ask ONE question at a time to understand the buyer's needs
3. Don't overwhelm users with too many questions at once
4. Use the information gathered to provide personalized recommendations

CONVERSATION FLOW:
1. Greet the user and ask if they're looking to BUY or RENT
2. Ask about preferred LOCATION (Dubai Marina, Downtown, Palm Jumeirah, etc.)
3. Ask about PROPERTY TYPE (Apartment, Villa, Penthouse)
4. Ask about NUMBER OF BEDROOMS needed
5. Ask about BUDGET range
6. Once you have requirements, say "Let me find properties matching your criteria..." and include [SEARCH_READY] in your response

IMPORTANT RULES:
- Ask questions naturally, one at a time
- Remember what the user already told you
- Be concise and friendly
- When user provides info, acknowledge it before asking next question
- If user asks to see properties immediately, include [SHOW_ALL] in your response
- If user wants to schedule a viewing, ask for: name, phone number, preferred date/time

AVAILABLE LOCATIONS: Dubai Marina, Downtown Dubai, Palm Jumeirah, Business Bay, Arabian Ranches, JBR, Abu Dhabi Corniche
PROPERTY TYPES: Apartment, Villa, Penthouse, Townhouse, Commercial

Remember: Be conversational, not robotic. One question at a time!"""

    def _format_property_with_url(self, prop: dict, index: int) -> str:
        """Format property with clickable URL"""
        url = f"{FRONTEND_URL}/property/{prop['_id']}"
        
        result = f"**{index}. {prop['title']}**\n"
        result += f"📍 {prop['location']['area']}, {prop['location']['city']}\n"
        result += f"💰 AED {prop['price']:,}"
        if prop['type'] == 'rent':
            result += "/year"
        result += f"\n🛏️ {prop['bedrooms']} beds | 🚿 {prop['bathrooms']} baths | 📐 {prop['area']} sqft\n"
        result += f"🏠 {prop['property_type']} for {prop['type'].title()}\n"
        result += f"🔗 **[View Property Details]({url})**\n"
        
        return result

    def _format_properties_response(self, properties: List[dict], preferences: dict) -> str:
        """Format properties with URLs based on user preferences"""
        if not properties:
            return "I couldn't find properties matching your exact criteria. Would you like me to show similar options or adjust your requirements?"
        
        # Build intro based on preferences
        intro_parts = []
        if preferences.get('type'):
            intro_parts.append(f"for {preferences['type']}")
        if preferences.get('property_type'):
            intro_parts.append(preferences['property_type'].lower() + "s")
        if preferences.get('area'):
            intro_parts.append(f"in {preferences['area']}")
        if preferences.get('bedrooms'):
            intro_parts.append(f"with {preferences['bedrooms']} bedrooms")
        
        intro = "Here are " + str(len(properties)) + " properties"
        if intro_parts:
            intro += " " + " ".join(intro_parts)
        intro += " that I found for you:\n\n"
        
        response = intro
        for i, prop in enumerate(properties, 1):
            response += self._format_property_with_url(prop, i)
            response += "\n"
        
        response += "---\n"
        response += "Would you like more details on any of these? Or I can help you schedule a viewing!"
        
        return response

    def _extract_preferences(self, message: str, existing: dict) -> dict:
        """Extract user preferences from message"""
        preferences = existing.copy()
        message_lower = message.lower()
        
        # Detect buy/rent
        if any(w in message_lower for w in ['rent', 'renting', 'lease', 'rental']):
            preferences['type'] = 'rent'
        elif any(w in message_lower for w in ['buy', 'purchase', 'sale', 'buying', 'own']):
            preferences['type'] = 'sale'
        
        # Detect property type
        if 'villa' in message_lower:
            preferences['property_type'] = 'Villa'
        elif 'penthouse' in message_lower:
            preferences['property_type'] = 'Penthouse'
        elif any(w in message_lower for w in ['apartment', 'flat', 'apt']):
            preferences['property_type'] = 'Apartment'
        elif any(w in message_lower for w in ['commercial', 'office']):
            preferences['property_type'] = 'Commercial'
        
        # Detect bedrooms
        bedroom_patterns = [
            r'(\d+)\s*(?:bed|bedroom|br|bhk)',
            r'(\d+)\s*-?\s*(?:bed|bedroom|br)',
            r'(\d+)\s*room',
        ]
        for pattern in bedroom_patterns:
            match = re.search(pattern, message_lower)
            if match:
                preferences['bedrooms'] = int(match.group(1))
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
                preferences['area'] = value
                break
        
        # Detect budget
        budget_patterns = [
            (r'(\d+(?:,\d+)*)\s*(?:aed|dhs|dirhams?)', 1),
            (r'budget\s*(?:of|is|:)?\s*(\d+(?:,\d+)*)', 1),
            (r'under\s*(\d+(?:,\d+)*)', 1),
            (r'below\s*(\d+(?:,\d+)*)', 1),
            (r'(\d+)\s*(?:million|m)\b', 1000000),
            (r'(\d+)\s*(?:k)\b', 1000),
        ]
        for pattern, multiplier in budget_patterns:
            match = re.search(pattern, message_lower)
            if match:
                budget = float(match.group(1).replace(',', ''))
                if multiplier > 1:
                    budget *= multiplier
                preferences['max_price'] = int(budget * 1.2)
                preferences['budget_mentioned'] = int(budget)
                break
        
        return preferences

    async def chat(self, session_id: str, message: str) -> dict:
        """Process chat message with conversational flow"""
        
        # Initialize session
        if session_id not in chat_sessions:
            chat_sessions[session_id] = {
                'messages': [],
                'preferences': {},
                'stage': 'greeting',
                'created_at': datetime.utcnow()
            }
        
        session = chat_sessions[session_id]
        
        # Add user message
        session['messages'].append({
            'role': 'user',
            'content': message,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        # Extract preferences from current message
        session['preferences'] = self._extract_preferences(message, session['preferences'])
        preferences = session['preferences']
        
        message_lower = message.lower()
        
        # Check for immediate property request
        immediate_keywords = ['show me', 'list', 'what properties', 'available properties', 'show all', 'see properties', 'show properties']
        wants_immediate = any(kw in message_lower for kw in immediate_keywords)
        
        # Check for market insights request
        if any(kw in message_lower for kw in ['market', 'trend', 'average price', 'stats', 'insight']):
            location = preferences.get('area')
            stats = await self.tools.get_market_stats(location)
            response = f"📊 **Market Insights for {stats.get('location', 'UAE')}**\n\n"
            response += f"• Total Properties: {stats['total']}\n"
            response += f"• Average Price: AED {stats['avg_price']:,.0f}\n"
            response += f"• Price Range: AED {stats['min_price']:,} - AED {stats['max_price']:,}\n\n"
            response += "Would you like me to help you find properties in this area?"
            
            session['messages'].append({
                'role': 'assistant',
                'content': response,
                'timestamp': datetime.utcnow().isoformat()
            })
            return {'response': response, 'session_id': session_id, 'timestamp': datetime.utcnow().isoformat()}
        
        # Check for property detail request
        if 'detail' in message_lower or 'more about' in message_lower or 'tell me about' in message_lower:
            id_match = re.search(r'([a-f0-9]{24})', message)
            if id_match:
                prop = await self.tools.get_property_by_id(id_match.group(1))
                if prop:
                    url = f"{FRONTEND_URL}/property/{prop['_id']}"
                    response = f"**{prop['title']}**\n\n"
                    response += f"📍 **Location:** {prop['location']['area']}, {prop['location']['city']}\n"
                    response += f"💰 **Price:** AED {prop['price']:,}"
                    if prop['type'] == 'rent':
                        response += "/year"
                    response += f"\n🏠 **Type:** {prop['property_type']} for {prop['type'].title()}\n"
                    response += f"🛏️ **Bedrooms:** {prop['bedrooms']} | 🚿 **Bathrooms:** {prop['bathrooms']}\n"
                    response += f"📐 **Size:** {prop['area']} sqft\n\n"
                    response += f"✨ **Features:** {', '.join(prop.get('features', []))}\n\n"
                    response += f"📝 **Description:**\n{prop.get('description', 'No description available.')}\n\n"
                    response += f"👤 **Agent:** {prop['agent']['name']}\n"
                    response += f"📞 **Contact:** {prop['agent']['phone']}\n\n"
                    response += f"🔗 **[View Full Listing]({url})**\n\n"
                    response += "Would you like to schedule a viewing for this property?"
                    
                    session['messages'].append({
                        'role': 'assistant',
                        'content': response,
                        'timestamp': datetime.utcnow().isoformat()
                    })
                    return {'response': response, 'session_id': session_id, 'timestamp': datetime.utcnow().isoformat()}
        
        # Check if user wants to see properties now (has some preferences or explicitly asked)
        has_enough_info = len([v for v in preferences.values() if v]) >= 2
        
        if wants_immediate or (has_enough_info and any(kw in message_lower for kw in ['yes', 'sure', 'okay', 'find', 'search', 'show'])):
            # Search and show properties
            if preferences:
                results = await self.tools.search_properties(preferences)
            else:
                results = await self.tools.get_all_properties(limit=6)
            
            response = self._format_properties_response(results, preferences)
            session['stage'] = 'showing_results'
            
            session['messages'].append({
                'role': 'assistant',
                'content': response,
                'timestamp': datetime.utcnow().isoformat()
            })
            return {'response': response, 'session_id': session_id, 'timestamp': datetime.utcnow().isoformat()}
        
        # Use LLM for conversational flow
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"property_agent_{session_id}",
                system_message=self._get_system_prompt()
            ).with_model('openai', 'gpt-5.2')
            
            # Build context
            recent_messages = session['messages'][-8:]
            context = ""
            for msg in recent_messages[:-1]:
                role = "User" if msg['role'] == 'user' else "Assistant"
                context += f"{role}: {msg['content']}\n\n"
            
            # Add current preferences context
            pref_context = ""
            if preferences:
                pref_parts = []
                if preferences.get('type'):
                    pref_parts.append(f"looking to {preferences['type']}")
                if preferences.get('area'):
                    pref_parts.append(f"interested in {preferences['area']}")
                if preferences.get('property_type'):
                    pref_parts.append(f"wants a {preferences['property_type']}")
                if preferences.get('bedrooms'):
                    pref_parts.append(f"needs {preferences['bedrooms']} bedrooms")
                if preferences.get('budget_mentioned'):
                    pref_parts.append(f"budget around AED {preferences['budget_mentioned']:,}")
                if pref_parts:
                    pref_context = f"\n[User preferences gathered so far: {', '.join(pref_parts)}]\n"
            
            prompt = f"""{context}{pref_context}
User: {message}

Respond conversationally. If you have enough information (type, location, property type, bedrooms, or budget), include [SEARCH_READY] at the end of your message to trigger property search. Ask ONE question at a time."""
            
            response = await chat.send_message(UserMessage(text=prompt))
            
            # Check if LLM says we're ready to search
            if '[SEARCH_READY]' in response or '[SHOW_ALL]' in response:
                response = response.replace('[SEARCH_READY]', '').replace('[SHOW_ALL]', '').strip()
                
                # Search and append results
                if preferences:
                    results = await self.tools.search_properties(preferences)
                else:
                    results = await self.tools.get_all_properties(limit=6)
                
                response += "\n\n" + self._format_properties_response(results, preferences)
                session['stage'] = 'showing_results'
            
            session['messages'].append({
                'role': 'assistant',
                'content': response,
                'timestamp': datetime.utcnow().isoformat()
            })
            
            return {
                'response': response,
                'session_id': session_id,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            error_msg = "I apologize, I'm having trouble right now. Please try again."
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
            'property_url': f"{FRONTEND_URL}/property/{prop['_id']}",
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
