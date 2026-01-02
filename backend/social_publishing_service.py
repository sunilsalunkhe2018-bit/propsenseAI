"""
Social Publishing Service for PropSense AI
AI-powered caption generation for property listings on social media platforms.
Supports: Facebook, Instagram, Twitter/X, WhatsApp
"""

from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv
import os
import json
from pathlib import Path
from typing import Optional, Dict, List
from datetime import datetime

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Platform configurations
PLATFORM_CONFIGS = {
    "facebook": {
        "name": "Facebook",
        "max_chars": 63206,
        "image_count": 10,
        "supports_hashtags": True,
        "supports_emojis": True,
        "format": "long_form"
    },
    "instagram": {
        "name": "Instagram",
        "max_chars": 2200,
        "image_count": 10,
        "supports_hashtags": True,
        "supports_emojis": True,
        "format": "visual_first"
    },
    "twitter": {
        "name": "Twitter/X",
        "max_chars": 280,
        "image_count": 4,
        "supports_hashtags": True,
        "supports_emojis": True,
        "format": "concise"
    },
    "whatsapp": {
        "name": "WhatsApp",
        "max_chars": 65536,
        "image_count": 30,
        "supports_hashtags": False,
        "supports_emojis": True,
        "format": "shareable_link"
    }
}


class SocialPublishingService:
    """AI-powered social media content generator for property listings"""
    
    def __init__(self, api_key=None, provider='openai', model='gpt-5.2'):
        self.api_key = api_key or os.environ.get('EMERGENT_LLM_KEY', '')
        self.provider = provider
        self.model = model
    
    async def generate_captions(self, property_data: dict, platforms: List[str]) -> Dict[str, dict]:
        """Generate AI-optimized captions for multiple platforms"""
        
        results = {}
        
        for platform in platforms:
            if platform not in PLATFORM_CONFIGS:
                continue
            
            config = PLATFORM_CONFIGS[platform]
            caption = await self._generate_platform_caption(property_data, platform, config)
            results[platform] = {
                "caption": caption,
                "platform_name": config["name"],
                "max_chars": config["max_chars"],
                "max_images": config["image_count"],
                "char_count": len(caption)
            }
        
        return results
    
    async def _generate_platform_caption(self, property_data: dict, platform: str, config: dict) -> str:
        """Generate a caption optimized for a specific platform"""
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"social_{platform}_{datetime.now().strftime('%Y%m%d%H%M%S')}",
            system_message="""You are a professional real estate social media marketing expert.
            Create engaging, platform-optimized property listings that drive engagement and leads.
            Always highlight key property features, location benefits, and include a clear call-to-action.
            Use emojis strategically to improve readability and engagement."""
        ).with_model(self.provider, self.model)
        
        # Build property summary
        location = property_data.get('location', {})
        area_name = location.get('area', 'Dubai')
        city = location.get('city', 'Dubai')
        address = location.get('address', '')
        
        features = property_data.get('features', [])
        features_text = ', '.join(features[:5]) if features else 'Modern amenities'
        
        prompt = self._build_platform_prompt(property_data, platform, config, area_name, city, features_text)
        
        try:
            response = await chat.send_message(UserMessage(text=prompt))
            caption = response.strip()
            
            # Clean up any markdown formatting
            if caption.startswith('"') and caption.endswith('"'):
                caption = caption[1:-1]
            if caption.startswith("'") and caption.endswith("'"):
                caption = caption[1:-1]
            
            # Ensure character limit
            if len(caption) > config["max_chars"]:
                caption = caption[:config["max_chars"]-3] + "..."
            
            return caption
            
        except Exception as e:
            print(f"Caption generation error for {platform}: {str(e)}")
            return self._fallback_caption(property_data, platform, config)
    
    def _build_platform_prompt(self, property_data: dict, platform: str, config: dict, 
                                area_name: str, city: str, features_text: str) -> str:
        """Build platform-specific prompt for AI"""
        
        price = property_data.get('price', 0)
        price_formatted = f"AED {price:,}" if price else "Price on request"
        
        bedrooms = property_data.get('bedrooms', 0)
        bed_text = f"{bedrooms} Bedroom" if bedrooms else "Studio"
        
        prop_type = property_data.get('property_type', 'Property')
        listing_type = "Sale" if property_data.get('type') == 'sale' else "Rent"
        area_sqft = property_data.get('area', 0)
        
        base_info = f"""
Property Details:
- Title: {property_data.get('title', 'Luxury Property')}
- Type: {bed_text} {prop_type}
- Price: {price_formatted}
- Location: {area_name}, {city}
- Size: {area_sqft} sq ft
- Listing Type: For {listing_type}
- Key Features: {features_text}
"""
        
        if platform == "facebook":
            return f"""{base_info}

Create an engaging Facebook post for this property listing.
Requirements:
- Start with an attention-grabbing hook
- Include 2-3 emojis strategically placed
- Highlight 3-4 key selling points with bullet points or emojis
- Add relevant hashtags (5-7 hashtags)
- End with a compelling call-to-action
- Keep it informative but engaging, around 200-400 characters
- Make it shareable and professional

Output ONLY the caption text, no explanations."""

        elif platform == "instagram":
            return f"""{base_info}

Create an Instagram caption for this property listing.
Requirements:
- Start with an emoji and hook that stops the scroll
- Use line breaks for readability
- Include 3-4 key highlights with emojis
- Add 15-20 relevant hashtags at the end (mix of popular and niche)
- Include location-based hashtags like #Dubai #UAE #DubaiRealEstate
- End with engagement question or CTA before hashtags
- Maximum 2000 characters including hashtags

Output ONLY the caption text, no explanations."""

        elif platform == "twitter":
            return f"""{base_info}

Create a Twitter/X post for this property listing.
Requirements:
- MUST be under 280 characters including hashtags
- Start with attention-grabbing text
- Include price and key feature
- Use 1-2 emojis maximum
- Add 2-3 hashtags
- Keep it punchy and direct
- Include location

Output ONLY the tweet text, no explanations."""

        else:  # whatsapp
            return f"""{base_info}

Create a WhatsApp share message for this property listing.
Requirements:
- Friendly and conversational tone
- Include all key details (beds, baths, price, location)
- Use emojis to break up text and add visual appeal
- Include a "Forward to interested friends" suggestion
- Add contact info placeholder: "DM for more details"
- Keep it easy to read on mobile
- Around 300-500 characters

Output ONLY the message text, no explanations."""

    def _fallback_caption(self, property_data: dict, platform: str, config: dict) -> str:
        """Generate fallback caption if AI fails"""
        
        location = property_data.get('location', {})
        area_name = location.get('area', 'Dubai')
        city = location.get('city', 'Dubai')
        price = property_data.get('price', 0)
        price_formatted = f"AED {price:,}" if price else "Price on request"
        bedrooms = property_data.get('bedrooms', 0)
        bed_text = f"{bedrooms}BR" if bedrooms else "Studio"
        prop_type = property_data.get('property_type', 'Property')
        listing_type = "Sale" if property_data.get('type') == 'sale' else "Rent"
        
        if platform == "twitter":
            return f"🏠 {bed_text} {prop_type} for {listing_type} in {area_name}\n💰 {price_formatted}\n📍 {city}\n\n#DubaiRealEstate #Property"
        
        elif platform == "instagram":
            return f"""🏡 {bed_text} {prop_type} for {listing_type}

📍 Location: {area_name}, {city}
💰 Price: {price_formatted}

✨ Key Features:
• Modern design
• Prime location
• Great investment opportunity

📩 DM for more details or to schedule a viewing!

#DubaiRealEstate #Property #LuxuryLiving #{area_name.replace(' ', '')} #UAE #Dubai #RealEstate #PropertyForSale #DubaiProperty #Investment"""
        
        elif platform == "facebook":
            return f"""🏠 {property_data.get('title', 'Beautiful Property Available')}

{bed_text} {prop_type} for {listing_type}
📍 {area_name}, {city}
💰 {price_formatted}

✅ Prime Location
✅ Modern Amenities
✅ Excellent Investment

Contact us today for a viewing!

#DubaiRealEstate #Property #Dubai"""
        
        else:  # whatsapp
            return f"""🏡 *{property_data.get('title', 'Property Available')}*

📍 {area_name}, {city}
🛏️ {bed_text} {prop_type}
💰 {price_formatted}

Interested? Reply for more details or to schedule a viewing! 📱

_Forward to friends who might be interested!_"""

    def generate_whatsapp_share_link(self, property_data: dict, base_url: str) -> str:
        """Generate a WhatsApp share link for the property"""
        
        location = property_data.get('location', {})
        area_name = location.get('area', 'Dubai')
        price = property_data.get('price', 0)
        price_formatted = f"AED {price:,}" if price else "Price on request"
        bedrooms = property_data.get('bedrooms', 0)
        bed_text = f"{bedrooms}BR" if bedrooms else "Studio"
        prop_type = property_data.get('property_type', 'Property')
        
        property_id = property_data.get('_id', property_data.get('id', ''))
        property_url = f"{base_url}/property/{property_id}"
        
        message = f"""🏡 Check out this {bed_text} {prop_type} in {area_name}!

💰 {price_formatted}
🔗 {property_url}

Interested? Let me know!"""
        
        import urllib.parse
        encoded_message = urllib.parse.quote(message)
        return f"https://wa.me/?text={encoded_message}"


# Export instance
social_publishing_service = SocialPublishingService()
