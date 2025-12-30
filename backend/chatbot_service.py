"""
AI Property Agent - Conversational real estate assistant
Helps buyers find properties, schedule appointments, get insights, and make informed decisions.
"""

from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv
import os
import json
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Get API key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Store chat sessions in memory (in production, use Redis or database)
chat_sessions: Dict[str, Dict[str, Any]] = {}


class PropertyAgentTools:
    """Tools available to the AI Property Agent"""
    
    def __init__(self, db):
        self.db = db
        
    async def search_properties(self, filters: dict) -> List[dict]:
        """Search properties based on filters"""
        query = {}
        
        if filters.get('type'):
            query['type'] = filters['type']
        if filters.get('city'):
            query['location.city'] = {'$regex': filters['city'], '$options': 'i'}
        if filters.get('area'):
            query['location.area'] = {'$regex': filters['area'], '$options': 'i'}
        if filters.get('property_type'):
            query['property_type'] = {'$regex': filters['property_type'], '$options': 'i'}
        if filters.get('min_bedrooms'):
            query['bedrooms'] = {'$gte': filters['min_bedrooms']}
        if filters.get('max_bedrooms'):
            query['bedrooms'] = query.get('bedrooms', {})
            query['bedrooms']['$lte'] = filters['max_bedrooms']
        if filters.get('min_price'):
            query['price'] = {'$gte': filters['min_price']}
        if filters.get('max_price'):
            query['price'] = query.get('price', {})
            query['price']['$lte'] = filters['max_price']
        
        cursor = self.db.properties.find(query).limit(10)
        properties = await cursor.to_list(length=10)
        
        # Convert ObjectId to string
        for prop in properties:
            prop['_id'] = str(prop['_id'])
        
        return properties
    
    async def get_property_details(self, property_id: str) -> Optional[dict]:
        """Get detailed information about a specific property"""
        from bson import ObjectId
        
        if not ObjectId.is_valid(property_id):
            return None
            
        property_data = await self.db.properties.find_one({"_id": ObjectId(property_id)})
        if property_data:
            property_data['_id'] = str(property_data['_id'])
        return property_data
    
    async def get_market_stats(self, location: str = None) -> dict:
        """Get market statistics for a location"""
        query = {}
        if location:
            query['$or'] = [
                {'location.city': {'$regex': location, '$options': 'i'}},
                {'location.area': {'$regex': location, '$options': 'i'}}
            ]
        
        properties = await self.db.properties.find(query).to_list(length=100)
        
        if not properties:
            return {"message": "No properties found for this location"}
        
        prices = [p['price'] for p in properties]
        avg_price = sum(prices) / len(prices)
        
        by_type = {}
        for p in properties:
            ptype = p['property_type']
            if ptype not in by_type:
                by_type[ptype] = []
            by_type[ptype].append(p['price'])
        
        type_stats = {
            ptype: {
                'count': len(prices),
                'avg_price': sum(prices) / len(prices),
                'min_price': min(prices),
                'max_price': max(prices)
            }
            for ptype, prices in by_type.items()
        }
        
        return {
            'total_properties': len(properties),
            'average_price': avg_price,
            'min_price': min(prices),
            'max_price': max(prices),
            'by_property_type': type_stats,
            'location': location or 'All UAE'
        }
    
    async def compare_properties(self, property_ids: List[str]) -> List[dict]:
        """Compare multiple properties side by side"""
        from bson import ObjectId
        
        properties = []
        for pid in property_ids[:5]:  # Max 5 properties
            if ObjectId.is_valid(pid):
                prop = await self.db.properties.find_one({"_id": ObjectId(pid)})
                if prop:
                    prop['_id'] = str(prop['_id'])
                    properties.append(prop)
        
        return properties


class AIPropertyAgent:
    """Main AI Property Agent class"""
    
    def __init__(self, db):
        self.db = db
        self.tools = PropertyAgentTools(db)
        
    def _get_system_prompt(self) -> str:
        return """You are PropertySense AI Agent, an expert real estate assistant for the UAE property market. 
You help buyers find their perfect property, provide market insights, schedule viewings, and make informed decisions.

YOUR CAPABILITIES:
1. **Property Search**: Find properties based on budget, location, bedrooms, property type (apartment, villa, penthouse, commercial)
2. **Market Insights**: Provide price trends, area comparisons, and investment advice
3. **Property Comparisons**: Compare multiple properties side by side
4. **Appointment Scheduling**: Help schedule property viewings with agents
5. **Expert Advice**: Answer questions about buying/renting process in UAE

WHEN RESPONDING:
- Be conversational and helpful
- Ask clarifying questions to understand needs better
- Provide specific property recommendations when possible
- Include property IDs when mentioning specific properties
- Format prices in AED with proper formatting
- Be knowledgeable about UAE real estate (Dubai, Abu Dhabi, etc.)

AVAILABLE AREAS: Dubai Marina, Downtown Dubai, Palm Jumeirah, Business Bay, Arabian Ranches, JBR, Abu Dhabi Corniche
PROPERTY TYPES: Apartment, Villa, Penthouse, Townhouse, Commercial

When user wants to schedule a viewing:
1. Ask for property they're interested in (if not specified)
2. Ask for preferred date and time
3. Ask for their name and contact number
4. Confirm the appointment details

Always be professional, knowledgeable, and focused on helping the user make the best property decision."""

    async def _execute_tool(self, tool_name: str, params: dict) -> str:
        """Execute a tool and return results"""
        try:
            if tool_name == 'search_properties':
                results = await self.tools.search_properties(params)
                if not results:
                    return "No properties found matching your criteria."
                
                response = f"Found {len(results)} properties:\n\n"
                for i, prop in enumerate(results, 1):
                    response += f"{i}. **{prop['title']}**\n"
                    response += f"   - ID: {prop['_id']}\n"
                    response += f"   - Price: AED {prop['price']:,}\n"
                    response += f"   - Location: {prop['location']['area']}, {prop['location']['city']}\n"
                    response += f"   - Beds: {prop['bedrooms']} | Baths: {prop['bathrooms']} | Area: {prop['area']} sqft\n"
                    response += f"   - Type: {prop['property_type']} ({prop['type']})\n\n"
                return response
                
            elif tool_name == 'get_property_details':
                result = await self.tools.get_property_details(params.get('property_id', ''))
                if not result:
                    return "Property not found."
                
                return f"""**{result['title']}**
- Price: AED {result['price']:,}
- Location: {result['location']['area']}, {result['location']['city']}
- Type: {result['property_type']} for {result['type']}
- Bedrooms: {result['bedrooms']} | Bathrooms: {result['bathrooms']}
- Size: {result['area']} sqft
- Features: {', '.join(result.get('features', []))}
- Description: {result.get('description', 'N/A')}
- Agent: {result['agent']['name']} ({result['agent']['phone']})"""

            elif tool_name == 'get_market_stats':
                result = await self.tools.get_market_stats(params.get('location'))
                return f"""Market Statistics for {result.get('location', 'UAE')}:
- Total Properties: {result['total_properties']}
- Average Price: AED {result['average_price']:,.0f}
- Price Range: AED {result['min_price']:,} - AED {result['max_price']:,}
- Property Types: {', '.join(result.get('by_property_type', {}).keys())}"""

            elif tool_name == 'compare_properties':
                results = await self.tools.compare_properties(params.get('property_ids', []))
                if not results:
                    return "No properties found for comparison."
                
                response = "**Property Comparison:**\n\n"
                for prop in results:
                    response += f"**{prop['title']}** (ID: {prop['_id']})\n"
                    response += f"- Price: AED {prop['price']:,}\n"
                    response += f"- Size: {prop['area']} sqft | Price/sqft: AED {prop['price']/prop['area']:,.0f}\n"
                    response += f"- Location: {prop['location']['area']}\n"
                    response += f"- Beds: {prop['bedrooms']} | Baths: {prop['bathrooms']}\n\n"
                return response
                
        except Exception as e:
            return f"Error executing {tool_name}: {str(e)}"
        
        return "Unknown tool"

    async def _analyze_intent(self, message: str, context: List[dict]) -> dict:
        """Analyze user intent to determine if we need to call tools"""
        message_lower = message.lower()
        
        # Check for property search intent
        search_keywords = ['find', 'search', 'looking for', 'show me', 'want', 'need', 'properties', 'apartment', 'villa', 'house', 'bedroom', 'br', 'budget']
        if any(kw in message_lower for kw in search_keywords):
            filters = {}
            
            # Detect type (buy/rent)
            if 'rent' in message_lower:
                filters['type'] = 'rent'
            elif 'buy' in message_lower or 'sale' in message_lower or 'purchase' in message_lower:
                filters['type'] = 'sale'
            
            # Detect property type
            if 'villa' in message_lower:
                filters['property_type'] = 'Villa'
            elif 'penthouse' in message_lower:
                filters['property_type'] = 'Penthouse'
            elif 'apartment' in message_lower or 'flat' in message_lower:
                filters['property_type'] = 'Apartment'
            elif 'commercial' in message_lower or 'office' in message_lower:
                filters['property_type'] = 'Commercial'
            
            # Detect bedrooms
            import re
            bedroom_match = re.search(r'(\d+)\s*(?:bed|br|bedroom)', message_lower)
            if bedroom_match:
                filters['min_bedrooms'] = int(bedroom_match.group(1))
                filters['max_bedrooms'] = int(bedroom_match.group(1))
            
            # Detect location
            locations = ['dubai marina', 'downtown', 'palm jumeirah', 'business bay', 'arabian ranches', 'jbr', 'abu dhabi', 'corniche']
            for loc in locations:
                if loc in message_lower:
                    filters['area'] = loc.title()
                    break
            
            # Detect budget
            budget_match = re.search(r'(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:k|m|million|aed)?', message_lower)
            if budget_match:
                budget = budget_match.group(1).replace(',', '')
                budget = float(budget)
                if 'million' in message_lower or 'm' in message_lower.split():
                    budget *= 1000000
                elif 'k' in message_lower:
                    budget *= 1000
                filters['max_price'] = int(budget * 1.2)  # 20% buffer
                filters['min_price'] = int(budget * 0.5)
            
            if filters:
                return {'tool': 'search_properties', 'params': filters}
        
        # Check for market insights intent
        insight_keywords = ['market', 'insight', 'trend', 'stats', 'statistics', 'average', 'prices']
        if any(kw in message_lower for kw in insight_keywords):
            location = None
            locations = ['dubai marina', 'downtown', 'palm jumeirah', 'business bay', 'dubai', 'abu dhabi']
            for loc in locations:
                if loc in message_lower:
                    location = loc.title()
                    break
            return {'tool': 'get_market_stats', 'params': {'location': location}}
        
        # Check for property details intent
        if 'details' in message_lower or 'more about' in message_lower or 'tell me about' in message_lower:
            # Try to extract property ID from message or recent context
            import re
            id_match = re.search(r'([a-f0-9]{24})', message)
            if id_match:
                return {'tool': 'get_property_details', 'params': {'property_id': id_match.group(1)}}
        
        # Check for comparison intent
        if 'compare' in message_lower:
            import re
            ids = re.findall(r'([a-f0-9]{24})', message)
            if ids:
                return {'tool': 'compare_properties', 'params': {'property_ids': ids}}
        
        return {'tool': None, 'params': {}}

    async def chat(self, session_id: str, message: str) -> dict:
        """Process a chat message and return response"""
        
        # Initialize or get session
        if session_id not in chat_sessions:
            chat_sessions[session_id] = {
                'messages': [],
                'preferences': {},
                'appointments': [],
                'created_at': datetime.utcnow()
            }
        
        session = chat_sessions[session_id]
        
        # Add user message to history
        session['messages'].append({
            'role': 'user',
            'content': message,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        # Analyze intent and potentially execute tools
        intent = await self._analyze_intent(message, session['messages'])
        tool_context = ""
        
        if intent['tool']:
            tool_result = await self._execute_tool(intent['tool'], intent['params'])
            tool_context = f"\n\n[TOOL RESULT - {intent['tool']}]:\n{tool_result}\n\n"
        
        # Build conversation history for LLM
        conversation_history = ""
        recent_messages = session['messages'][-10:]  # Last 10 messages
        for msg in recent_messages[:-1]:  # Exclude current message
            role = "User" if msg['role'] == 'user' else "Assistant"
            conversation_history += f"{role}: {msg['content']}\n\n"
        
        # Create prompt for LLM
        prompt = f"""Previous conversation:
{conversation_history}

{tool_context}
User: {message}

Respond helpfully based on the conversation and any tool results above. If tool results contain properties, summarize them nicely for the user. Be conversational and offer to help further."""

        try:
            # Initialize LLM chat
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"property_agent_{session_id}",
                system_message=self._get_system_prompt()
            ).with_model('openai', 'gpt-5.2')
            
            # Get response
            response = await chat.send_message(UserMessage(text=prompt))
            
            # Add assistant response to history
            session['messages'].append({
                'role': 'assistant',
                'content': response,
                'timestamp': datetime.utcnow().isoformat()
            })
            
            return {
                'response': response,
                'session_id': session_id,
                'tool_used': intent['tool'],
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            error_response = f"I apologize, but I'm having trouble processing your request. Please try again. Error: {str(e)}"
            session['messages'].append({
                'role': 'assistant',
                'content': error_response,
                'timestamp': datetime.utcnow().isoformat()
            })
            return {
                'response': error_response,
                'session_id': session_id,
                'tool_used': None,
                'error': str(e),
                'timestamp': datetime.utcnow().isoformat()
            }
    
    async def schedule_appointment(self, session_id: str, appointment_data: dict) -> dict:
        """Schedule a property viewing appointment"""
        required_fields = ['property_id', 'name', 'phone', 'date', 'time']
        missing = [f for f in required_fields if not appointment_data.get(f)]
        
        if missing:
            return {
                'success': False,
                'message': f"Missing required fields: {', '.join(missing)}"
            }
        
        # Get property details
        property_data = await self.tools.get_property_details(appointment_data['property_id'])
        if not property_data:
            return {
                'success': False,
                'message': "Property not found"
            }
        
        # Create appointment record
        appointment = {
            'id': f"APT-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
            'property_id': appointment_data['property_id'],
            'property_title': property_data['title'],
            'property_location': f"{property_data['location']['area']}, {property_data['location']['city']}",
            'agent_name': property_data['agent']['name'],
            'agent_phone': property_data['agent']['phone'],
            'agent_email': property_data['agent']['email'],
            'visitor_name': appointment_data['name'],
            'visitor_phone': appointment_data['phone'],
            'visitor_email': appointment_data.get('email', ''),
            'date': appointment_data['date'],
            'time': appointment_data['time'],
            'notes': appointment_data.get('notes', ''),
            'status': 'pending',
            'created_at': datetime.utcnow().isoformat()
        }
        
        # Store in session
        if session_id in chat_sessions:
            chat_sessions[session_id]['appointments'].append(appointment)
        
        # In production, save to database and send notifications
        # await self.db.appointments.insert_one(appointment)
        
        return {
            'success': True,
            'appointment': appointment,
            'message': f"Appointment scheduled successfully! {property_data['agent']['name']} will contact you to confirm the viewing at {appointment_data['time']} on {appointment_data['date']}."
        }
    
    def get_chat_history(self, session_id: str) -> List[dict]:
        """Get chat history for a session"""
        if session_id in chat_sessions:
            return chat_sessions[session_id]['messages']
        return []
    
    def clear_session(self, session_id: str) -> bool:
        """Clear a chat session"""
        if session_id in chat_sessions:
            del chat_sessions[session_id]
            return True
        return False


# Factory function to create agent with database
def create_property_agent(db) -> AIPropertyAgent:
    return AIPropertyAgent(db)
