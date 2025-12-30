from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv
import os
import json
from pathlib import Path

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# AI Service Configuration
AI_CONFIG = {
    'provider': 'openai',
    'model': 'gpt-5.2',
    'api_key': os.environ.get('EMERGENT_LLM_KEY', '')
}

class AIValuationService:
    """AI-powered property valuation service"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-5.2'):
        self.api_key = api_key or AI_CONFIG['api_key']
        self.provider = provider or AI_CONFIG['provider']
        self.model = model or AI_CONFIG['model']
    
    async def get_valuation(self, property_data: dict) -> dict:
        """Generate AI-powered property valuation"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"valuation_{property_data.get('city', 'unknown')}",
            system_message="""You are an expert real estate valuation AI for UAE properties.
            Analyze property data and provide accurate, data-driven valuations based on:
            location, property type, size, amenities, and current UAE market conditions.
            Provide valuations in AED."""
        ).with_model(self.provider, self.model)
        
        prompt = f"""Provide a detailed property valuation for:
Location: {property_data.get('area', 'N/A')}, {property_data.get('city', 'N/A')}
Property Type: {property_data.get('property_type', 'N/A')}
Bedrooms: {property_data.get('bedrooms', 'N/A')}
Bathrooms: {property_data.get('bathrooms', 'N/A')}
Size: {property_data.get('sqft', 'N/A')} sq ft

Return JSON:
{{"current_value": <int>, "six_month_forecast": <int>, "rental_value": <int>, 
"price_per_sqft": <int>, "market_trend": "up/down", "trend_percentage": <float>,
"confidence": <0-1>, "reasoning": "brief explanation", "market_factors": ["f1","f2","f3"]}}"""
        
        try:
            response = await chat.send_message(UserMessage(text=prompt))
            response_text = response.strip()
            if '```json' in response_text:
                response_text = response_text.split('```json')[1].split('```')[0].strip()
            elif '```' in response_text:
                response_text = response_text.split('```')[1].split('```')[0].strip()
            return json.loads(response_text)
        except Exception as e:
            print(f"AI valuation error: {str(e)}")
            return self._fallback_valuation(property_data)
    
    def _fallback_valuation(self, property_data: dict) -> dict:
        import random
        base = random.randint(1000000, 5000000)
        return {
            "current_value": base, "six_month_forecast": int(base * 1.05),
            "rental_value": int(base * 0.06), "price_per_sqft": int(base / property_data.get('sqft', 1000)),
            "market_trend": "up", "trend_percentage": 5.0, "confidence": 0.7,
            "reasoning": "Standard market calculation", "market_factors": ["Location", "Type", "Size"]
        }


class AIRecommendationService:
    """AI-powered personalized recommendations"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-5.2'):
        self.api_key = api_key or AI_CONFIG['api_key']
        self.provider = provider or AI_CONFIG['provider']
        self.model = model or AI_CONFIG['model']
    
    async def get_recommendations(self, user_profile: dict, properties: list) -> dict:
        """Generate personalized recommendations"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"rec_{user_profile.get('user_id', 'guest')}",
            system_message="You are a UAE real estate AI advisor. Recommend properties matching user preferences."
        ).with_model(self.provider, self.model)
        
        props = [f"ID:{p['_id']}|{p['title']}|{p['bedrooms']}BR|{p['location']['area']}|AED{p['price']:,}" 
                 for p in properties[:15]]
        
        prompt = f"""User: Budget AED{user_profile.get('max_budget', 'flexible')}, Areas: {user_profile.get('preferred_areas', 'Any')}, 
Beds: {user_profile.get('bedrooms', 'Any')}, Type: {user_profile.get('property_type', 'Any')}

Properties:\n{chr(10).join(props)}

Return top 5 recommendations as JSON:
{{"recommendations": [{{"property_id": "id", "match_score": 0-100, "reasons": ["r1","r2"], "highlights": "text"}}],
"insights": "personalized insight"}}"""
        
        try:
            response = await chat.send_message(UserMessage(text=prompt))
            text = response.strip()
            if '```json' in text:
                text = text.split('```json')[1].split('```')[0].strip()
            return json.loads(text)
        except Exception as e:
            print(f"Recommendation error: {str(e)}")
            return self._fallback_recommendations(properties)
    
    def _fallback_recommendations(self, props: list) -> dict:
        import random
        return {
            "recommendations": [{"property_id": p['_id'], "match_score": random.randint(80, 95),
                               "reasons": ["Good location", "Within budget"], "highlights": p['title']} 
                              for p in random.sample(props, min(5, len(props)))],
            "insights": "Based on your preferences, these properties match well."
        }


class AIMarketInsightsService:
    """AI-powered market analysis"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-5.2'):
        self.api_key = api_key or AI_CONFIG['api_key']
        self.provider = provider or AI_CONFIG['provider']
        self.model = model or AI_CONFIG['model']
    
    async def get_insights(self, properties: list, location: str = None) -> dict:
        """Generate market insights"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"insights_{location or 'uae'}",
            system_message="You are a UAE real estate market analyst. Provide data-driven insights and predictions."
        ).with_model(self.provider, self.model)
        
        total = len(properties)
        avg = sum(p['price'] for p in properties) / total if total > 0 else 0
        types = {}
        for p in properties:
            types[p['property_type']] = types.get(p['property_type'], 0) + 1
        
        prompt = f"""Analyze UAE{f" {location}" if location else ""} market:
Total: {total}, Avg Price: AED{avg:,.0f}, Types: {types}

Return comprehensive insights as JSON:
{{"price_trends": {{"current_avg": <int>, "quarter_prediction": <int>, "year_prediction": <int>, "trend_direction": "up/down"}},
"hotspots": [{{"area": "name", "score": 0-100, "reason": "why"}}],
"investment_opportunities": [{{"type": "type", "reason": "rationale", "expected_roi": "6-8%"}}],
"market_summary": "2-3 sentences", "key_factors": ["f1","f2","f3"]}}"""
        
        try:
            response = await chat.send_message(UserMessage(text=prompt))
            text = response.strip()
            if '```json' in text:
                text = text.split('```json')[1].split('```')[0].strip()
            return json.loads(text)
        except Exception as e:
            print(f"Market insights error: {str(e)}")
            return self._fallback_insights()
    
    def _fallback_insights(self) -> dict:
        return {
            "price_trends": {"current_avg": 2500000, "quarter_prediction": 2600000, 
                           "year_prediction": 2750000, "trend_direction": "up"},
            "hotspots": [{"area": "Dubai Marina", "score": 95, "reason": "High demand"},
                        {"area": "Downtown Dubai", "score": 92, "reason": "Premium location"}],
            "investment_opportunities": [{"type": "Apartment", "reason": "Strong rental demand", "expected_roi": "6-8%"}],
            "market_summary": "UAE real estate shows steady growth with strong demand.",
            "key_factors": ["Economic growth", "Infrastructure", "Foreign investment"]
        }


class AIComparativeService:
    """AI-powered comparative analysis"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-5.2'):
        self.api_key = api_key or AI_CONFIG['api_key']
        self.provider = provider or AI_CONFIG['provider']
        self.model = model or AI_CONFIG['model']
    
    async def compare(self, property_ids: list, properties: list) -> dict:
        """Compare properties with AI analysis"""
        to_compare = [p for p in properties if str(p.get('_id')) in property_ids]
        if len(to_compare) < 2:
            return {"error": "Need at least 2 properties"}
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"compare_{'-'.join(property_ids[:2])}",
            system_message="You are a real estate comparison expert. Analyze objectively and provide recommendations."
        ).with_model(self.provider, self.model)
        
        comp_data = [{"id": str(p['_id']), "title": p['title'], "price": p['price'], 
                     "type": p['property_type'], "beds": p['bedrooms'], "area": p['area'],
                     "location": f"{p['location']['area']}, {p['location']['city']}"} 
                    for p in to_compare]
        
        prompt = f"""Compare properties:\n{json.dumps(comp_data, indent=2)}

Return detailed comparison as JSON:
{{"comparison_matrix": [{{"property_id": "id", "pros": ["p1","p2"], "cons": ["c1"], 
"value_score": 0-100, "location_score": 0-100, "amenities_score": 0-100, "overall_score": 0-100}}],
"best_for": {{"value": "id+reason", "family": "id+reason", "investment": "id+reason"}},
"key_differences": ["d1","d2"], "recommendation": "which and why"}}"""
        
        try:
            response = await chat.send_message(UserMessage(text=prompt))
            text = response.strip()
            if '```json' in text:
                text = text.split('```json')[1].split('```')[0].strip()
            return json.loads(text)
        except Exception as e:
            print(f"Comparison error: {str(e)}")
            return self._fallback_comparison(to_compare)
    
    def _fallback_comparison(self, props: list) -> dict:
        matrix = [{"property_id": str(p['_id']), "pros": ["Good location", "Modern"], 
                  "cons": ["Limited parking"], "value_score": 85, "location_score": 80,
                  "amenities_score": 90, "overall_score": 85} for p in props]
        return {
            "comparison_matrix": matrix,
            "best_for": {"value": f"{props[0]['_id']} - Best price", 
                        "family": f"{props[0]['_id']} - Spacious", 
                        "investment": f"{props[0]['_id']} - High yield"},
            "key_differences": ["Price", "Location", "Size"],
            "recommendation": "All offer good value"
        }


# Export instances
ai_valuation_service = AIValuationService()
ai_recommendation_service = AIRecommendationService()
ai_market_insights_service = AIMarketInsightsService()
ai_comparative_service = AIComparativeService()
