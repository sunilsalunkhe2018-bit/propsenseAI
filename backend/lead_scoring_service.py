"""
AI Lead Scoring Service for PropSense AI
Uses GPT-4o to analyze leads and generate scores with recommendations
"""

import os
import json
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage

from lead_models import (
    Lead, LeadScore, ScoreBreakdown, NextStep,
    BuyerProfile, CommunicationRecord, EngagementRecord
)

load_dotenv()


class LeadScoringService:
    def __init__(self):
        self.api_key = os.environ.get('EMERGENT_LLM_KEY')
        self.model_provider = "openai"
        self.model_name = "gpt-4o"
    
    async def score_lead(
        self,
        buyer_profile: Dict[str, Any],
        property_details: Dict[str, Any],
        communication_history: List[Dict[str, Any]],
        engagement_history: List[Dict[str, Any]],
        market_context: Optional[Dict[str, Any]] = None
    ) -> LeadScore:
        """
        Score a lead using AI analysis of multiple factors
        """
        # Calculate component scores
        breakdown = await self._calculate_score_breakdown(
            buyer_profile,
            property_details,
            communication_history,
            engagement_history,
            market_context
        )
        
        # Calculate total score (weighted average)
        weights = {
            'market_trend': 0.15,
            'buyer_profile': 0.20,
            'communication': 0.20,
            'property_match': 0.20,
            'engagement': 0.15,
            'financial_readiness': 0.10
        }
        
        total_score = (
            breakdown.market_trend_score * weights['market_trend'] +
            breakdown.buyer_profile_score * weights['buyer_profile'] +
            breakdown.communication_score * weights['communication'] +
            breakdown.property_match_score * weights['property_match'] +
            breakdown.engagement_score * weights['engagement'] +
            breakdown.financial_readiness_score * weights['financial_readiness']
        )
        
        # Determine score label
        if total_score >= 70:
            score_label = "hot"
            priority = 1
        elif total_score >= 50:
            score_label = "warm"
            priority = 2
        else:
            score_label = "cold"
            priority = 3
        
        # Get AI insights and next steps
        ai_analysis = await self._get_ai_analysis(
            buyer_profile,
            property_details,
            communication_history,
            engagement_history,
            market_context,
            breakdown,
            total_score
        )
        
        return LeadScore(
            lead_id="",  # Will be set by caller
            total_score=round(total_score, 1),
            score_label=score_label,
            breakdown=breakdown,
            next_steps=ai_analysis['next_steps'],
            ai_insights=ai_analysis['insights'],
            conversion_probability=ai_analysis['conversion_probability'],
            recommended_priority=priority,
            scored_at=datetime.now(timezone.utc)
        )
    
    async def _calculate_score_breakdown(
        self,
        buyer_profile: Dict[str, Any],
        property_details: Dict[str, Any],
        communication_history: List[Dict[str, Any]],
        engagement_history: List[Dict[str, Any]],
        market_context: Optional[Dict[str, Any]]
    ) -> ScoreBreakdown:
        """
        Calculate individual score components
        """
        # Market Trend Score
        market_score = self._calculate_market_score(property_details, market_context)
        
        # Buyer Profile Score
        buyer_score = self._calculate_buyer_profile_score(buyer_profile)
        
        # Communication Score
        comm_score = self._calculate_communication_score(communication_history)
        
        # Property Match Score
        match_score = self._calculate_property_match_score(buyer_profile, property_details)
        
        # Engagement Score
        engagement_score = self._calculate_engagement_score(engagement_history)
        
        # Financial Readiness Score
        financial_score = self._calculate_financial_score(buyer_profile, property_details)
        
        return ScoreBreakdown(
            market_trend_score=market_score,
            buyer_profile_score=buyer_score,
            communication_score=comm_score,
            property_match_score=match_score,
            engagement_score=engagement_score,
            financial_readiness_score=financial_score
        )
    
    def _calculate_market_score(self, property_details: Dict, market_context: Optional[Dict]) -> float:
        """Score based on market conditions"""
        score = 50  # Base score
        
        if market_context:
            # Positive market trends
            trend = market_context.get('trend', '')
            if '+' in str(trend):
                score += 20
            elif '-' in str(trend):
                score -= 10
            
            # High demand area
            if market_context.get('demand_level') == 'high':
                score += 15
            elif market_context.get('demand_level') == 'low':
                score -= 10
            
            # Days on market
            dom = market_context.get('days_on_market', 30)
            if dom < 15:
                score += 10
            elif dom > 60:
                score -= 10
        
        return min(max(score, 0), 100)
    
    def _calculate_buyer_profile_score(self, buyer: Dict) -> float:
        """Score based on buyer profile completeness and quality"""
        score = 30  # Base score
        
        # Complete profile fields
        if buyer.get('phone'):
            score += 10
        if buyer.get('budget_min') or buyer.get('budget_max'):
            score += 15
        if buyer.get('preferred_areas'):
            score += 10
        if buyer.get('preferred_property_types'):
            score += 10
        if buyer.get('investment_timeline'):
            timeline = buyer.get('investment_timeline', '')
            if timeline == 'immediate':
                score += 20
            elif timeline == '1-3 months':
                score += 15
            elif timeline == '3-6 months':
                score += 10
        
        # Buyer type bonus
        buyer_type = buyer.get('buyer_type', '')
        if buyer_type == 'investor':
            score += 5
        elif buyer_type == 'upgrade':
            score += 5
        
        return min(max(score, 0), 100)
    
    def _calculate_communication_score(self, communications: List[Dict]) -> float:
        """Score based on communication history"""
        if not communications:
            return 20  # Low score for no communication
        
        score = 40  # Base score
        
        # Number of interactions
        num_comms = len(communications)
        if num_comms >= 5:
            score += 20
        elif num_comms >= 3:
            score += 15
        elif num_comms >= 1:
            score += 10
        
        # Recent communication
        try:
            latest = max(communications, key=lambda x: x.get('timestamp', ''))
            latest_time = datetime.fromisoformat(str(latest.get('timestamp', '')).replace('Z', '+00:00'))
            days_ago = (datetime.now(timezone.utc) - latest_time).days
            if days_ago <= 1:
                score += 20
            elif days_ago <= 3:
                score += 15
            elif days_ago <= 7:
                score += 10
        except Exception:
            pass
        
        # Sentiment analysis
        positive_count = sum(1 for c in communications if c.get('sentiment') == 'positive')
        if positive_count > 0:
            score += min(positive_count * 5, 15)
        
        # Response rate
        inbound = sum(1 for c in communications if c.get('direction') == 'inbound')
        if inbound > 0:
            score += 10
        
        return min(max(score, 0), 100)
    
    def _calculate_property_match_score(self, buyer: Dict, property_details: Dict) -> float:
        """Score based on how well property matches buyer requirements"""
        score = 30  # Base score
        
        # Budget match - handle None values
        price = property_details.get('price') or 0
        budget_min = buyer.get('budget_min') or 0
        budget_max = buyer.get('budget_max') or float('inf')
        
        if budget_min or budget_max != float('inf'):
            if budget_min <= price <= budget_max:
                score += 25
            elif price < budget_min:
                score += 15  # Under budget is good
            elif budget_max != float('inf') and price <= budget_max * 1.1:  # Within 10% over
                score += 10
        
        # Area match
        property_area = property_details.get('location', {}).get('area', '')
        preferred_areas = buyer.get('preferred_areas') or []
        if property_area and preferred_areas:
            if any(area.lower() in property_area.lower() for area in preferred_areas):
                score += 20
        
        # Property type match
        property_type = property_details.get('property_type', '')
        preferred_types = buyer.get('preferred_property_types') or []
        if property_type and preferred_types:
            if any(pt.lower() == property_type.lower() for pt in preferred_types):
                score += 15
        
        # Bedroom match - handle None values
        bedrooms = property_details.get('bedrooms') or 0
        bed_min = buyer.get('bedrooms_min') or 0
        bed_max = buyer.get('bedrooms_max') or 10
        if bed_min <= bedrooms <= bed_max:
            score += 10
        
        return min(max(score, 0), 100)
    
    def _calculate_engagement_score(self, engagements: List[Dict]) -> float:
        """Score based on buyer engagement activities"""
        if not engagements:
            return 15  # Low score for no engagement
        
        score = 30  # Base score
        
        # Count engagement types
        views = sum(1 for e in engagements if e.get('engagement_type') == 'view')
        saves = sum(1 for e in engagements if e.get('engagement_type') == 'save')
        inquiries = sum(1 for e in engagements if e.get('engagement_type') == 'inquiry')
        tours = sum(1 for e in engagements if e.get('engagement_type') == 'tour_scheduled')
        
        # Score based on engagement type (higher value actions score more)
        if tours > 0:
            score += 30
        if inquiries > 0:
            score += min(inquiries * 10, 20)
        if saves > 0:
            score += min(saves * 5, 15)
        if views >= 3:
            score += 10
        elif views >= 1:
            score += 5
        
        return min(max(score, 0), 100)
    
    def _calculate_financial_score(self, buyer: Dict, property_details: Dict) -> float:
        """Score based on financial readiness indicators"""
        score = 30  # Base score
        
        # Pre-approval status
        if buyer.get('pre_approved'):
            score += 40
        
        # Budget alignment - handle None values
        price = property_details.get('price') or 0
        budget_max = buyer.get('budget_max') or 0
        if budget_max and price:
            if price <= budget_max * 0.8:  # Well within budget
                score += 20
            elif price <= budget_max:
                score += 15
            elif price <= budget_max * 1.1:
                score += 5
        
        # Investment timeline (financial readiness indicator)
        timeline = buyer.get('investment_timeline') or ''
        if timeline == 'immediate':
            score += 10
        elif timeline == '1-3 months':
            score += 5
        
        return min(max(score, 0), 100)
    
    async def _get_ai_analysis(
        self,
        buyer_profile: Dict,
        property_details: Dict,
        communication_history: List[Dict],
        engagement_history: List[Dict],
        market_context: Optional[Dict],
        breakdown: ScoreBreakdown,
        total_score: float
    ) -> Dict:
        """Get AI-powered insights and next steps"""
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"lead_scoring_{datetime.now().timestamp()}",
            system_message="""You are an expert real estate sales advisor AI. Your role is to analyze leads and provide actionable insights to help agents convert them into sales.

You must respond with a valid JSON object containing:
1. "insights": A concise paragraph (2-3 sentences) summarizing the lead quality and key observations
2. "conversion_probability": A number between 0-100 representing likelihood of conversion
3. "next_steps": An array of 3-5 recommended actions, each with:
   - "priority": 1-5 (1 is highest)
   - "action": Brief action description
   - "reasoning": Why this action is recommended
   - "timing": "immediate", "within_24h", or "within_week"
   - "script_suggestion": Optional conversation script or talking points

Always respond with valid JSON only, no additional text."""
        ).with_model(self.model_provider, self.model_name)
        
        # Prepare context for AI
        context = f"""Analyze this real estate lead and provide conversion recommendations:

## Lead Score: {total_score}/100 ({"HOT" if total_score >= 70 else "WARM" if total_score >= 50 else "COLD"})

## Score Breakdown:
- Market Trend Score: {breakdown.market_trend_score}/100
- Buyer Profile Score: {breakdown.buyer_profile_score}/100
- Communication Score: {breakdown.communication_score}/100
- Property Match Score: {breakdown.property_match_score}/100
- Engagement Score: {breakdown.engagement_score}/100
- Financial Readiness Score: {breakdown.financial_readiness_score}/100

## Buyer Profile:
{json.dumps(buyer_profile, indent=2, default=str)}

## Property Details:
{json.dumps(property_details, indent=2, default=str)}

## Communication History ({len(communication_history)} interactions):
{json.dumps(communication_history[-5:], indent=2, default=str) if communication_history else "No communications yet"}

## Engagement History:
{json.dumps(engagement_history, indent=2, default=str) if engagement_history else "No engagements recorded"}

## Market Context:
{json.dumps(market_context, indent=2, default=str) if market_context else "Standard market conditions"}

Provide your analysis as a JSON object:"""
        
        try:
            response = await chat.send_message(UserMessage(text=context))
            
            # Parse AI response
            # Clean up response - remove markdown code blocks if present
            response_text = response.strip()
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            
            ai_result = json.loads(response_text.strip())
            
            # Convert next_steps to NextStep objects
            next_steps = [
                NextStep(
                    priority=step.get('priority', 3),
                    action=step.get('action', ''),
                    reasoning=step.get('reasoning', ''),
                    timing=step.get('timing', 'within_24h'),
                    script_suggestion=step.get('script_suggestion')
                )
                for step in ai_result.get('next_steps', [])
            ]
            
            return {
                'insights': ai_result.get('insights', 'Analysis complete.'),
                'conversion_probability': min(max(float(ai_result.get('conversion_probability', total_score)), 0), 100),
                'next_steps': next_steps
            }
            
        except Exception as e:
            print(f"AI analysis error: {str(e)}")
            # Fallback response
            return {
                'insights': f"Lead scored {total_score}/100. {'High priority lead requiring immediate attention.' if total_score >= 70 else 'Moderate lead with conversion potential.' if total_score >= 50 else 'Lead requires nurturing before conversion.'}",
                'conversion_probability': total_score * 0.8,
                'next_steps': [
                    NextStep(
                        priority=1,
                        action="Follow up with personalized message",
                        reasoning="Maintain engagement and show interest",
                        timing="within_24h",
                        script_suggestion="Hi [Name], I noticed your interest in the property. Would you like to schedule a viewing?"
                    ),
                    NextStep(
                        priority=2,
                        action="Send property comparison report",
                        reasoning="Help buyer make informed decision",
                        timing="within_week",
                        script_suggestion=None
                    )
                ]
            }


# Singleton instance
lead_scoring_service = LeadScoringService()
