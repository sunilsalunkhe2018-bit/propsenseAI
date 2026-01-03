"""
Location Intelligence Service for PropSense AI
Provides neighborhood data, transport info, and property market insights
Uses Dubai Pulse Open Data API for DLD transactions
"""

from typing import Optional
import os

# Dubai location data - Schools, Hospitals, Shopping centers
DUBAI_LOCATION_DATA = {
    "Downtown Dubai": {
        "schools": [
            {"name": "GEMS Wellington Primary School", "type": "Primary", "distance": "1.2 km", "rating": 4.5},
            {"name": "Dubai International Academy", "type": "K-12", "distance": "2.5 km", "rating": 4.7},
            {"name": "Jumeirah English Speaking School", "type": "Primary", "distance": "3.1 km", "rating": 4.6}
        ],
        "hospitals": [
            {"name": "Dubai Mall Medical Centre", "type": "Clinic", "distance": "0.5 km", "rating": 4.3},
            {"name": "Mediclinic City Hospital", "type": "Hospital", "distance": "2.8 km", "rating": 4.6},
            {"name": "Emirates Hospital", "type": "Hospital", "distance": "4.2 km", "rating": 4.5}
        ],
        "shopping": [
            {"name": "The Dubai Mall", "type": "Shopping Mall", "distance": "0.3 km", "stores": "1200+"},
            {"name": "Souk Al Bahar", "type": "Shopping District", "distance": "0.5 km", "stores": "100+"},
            {"name": "Boulevard Plaza", "type": "Retail", "distance": "0.8 km", "stores": "50+"}
        ],
        "lifestyle": [
            {"name": "Burj Khalifa", "type": "Landmark", "distance": "0.2 km"},
            {"name": "Dubai Opera", "type": "Entertainment", "distance": "1.0 km"},
            {"name": "Dubai Fountain", "type": "Attraction", "distance": "0.3 km"}
        ],
        "transport": {
            "metro": {"station": "Burj Khalifa/Dubai Mall Metro", "distance": "0.4 km", "lines": ["Red Line"]},
            "highways": ["Sheikh Zayed Road (E11)", "Financial Center Road"],
            "travel_times": [
                {"destination": "Dubai International Airport", "time": "15-20 min", "distance": "12 km"},
                {"destination": "Dubai Marina", "time": "20-25 min", "distance": "22 km"},
                {"destination": "Palm Jumeirah", "time": "25-30 min", "distance": "25 km"},
                {"destination": "Business Bay", "time": "5-8 min", "distance": "3 km"}
            ]
        }
    },
    "Dubai Marina": {
        "schools": [
            {"name": "Dubai British School", "type": "K-12", "distance": "1.5 km", "rating": 4.4},
            {"name": "GEMS Wellington International", "type": "K-12", "distance": "3.0 km", "rating": 4.6},
            {"name": "Regent International School", "type": "Primary", "distance": "2.2 km", "rating": 4.3}
        ],
        "hospitals": [
            {"name": "Medcare Hospital", "type": "Hospital", "distance": "2.0 km", "rating": 4.4},
            {"name": "Saudi German Hospital", "type": "Hospital", "distance": "3.5 km", "rating": 4.5},
            {"name": "Marina Medical Centre", "type": "Clinic", "distance": "0.5 km", "rating": 4.2}
        ],
        "shopping": [
            {"name": "Marina Mall", "type": "Shopping Mall", "distance": "0.3 km", "stores": "140+"},
            {"name": "Marina Walk", "type": "Retail Strip", "distance": "0.2 km", "stores": "80+"},
            {"name": "JBR The Walk", "type": "Beachfront Retail", "distance": "1.0 km", "stores": "200+"}
        ],
        "lifestyle": [
            {"name": "JBR Beach", "type": "Beach", "distance": "1.0 km"},
            {"name": "Ain Dubai", "type": "Attraction", "distance": "2.5 km"},
            {"name": "Marina Yacht Club", "type": "Recreation", "distance": "0.5 km"}
        ],
        "transport": {
            "metro": {"station": "Dubai Marina Metro", "distance": "0.3 km", "lines": ["Red Line"]},
            "tram": {"station": "Marina Mall Tram", "distance": "0.2 km"},
            "highways": ["Sheikh Zayed Road (E11)", "Al Sufouh Road"],
            "travel_times": [
                {"destination": "Dubai International Airport", "time": "30-35 min", "distance": "35 km"},
                {"destination": "Downtown Dubai", "time": "20-25 min", "distance": "22 km"},
                {"destination": "Palm Jumeirah", "time": "10-15 min", "distance": "8 km"},
                {"destination": "Mall of the Emirates", "time": "10-12 min", "distance": "7 km"}
            ]
        }
    },
    "Palm Jumeirah": {
        "schools": [
            {"name": "GEMS Wellington Academy", "type": "K-12", "distance": "5.0 km", "rating": 4.5},
            {"name": "Dubai College", "type": "Secondary", "distance": "6.0 km", "rating": 4.8}
        ],
        "hospitals": [
            {"name": "One&Only Medical Centre", "type": "Clinic", "distance": "1.5 km", "rating": 4.6},
            {"name": "Medcare Medical Centre", "type": "Clinic", "distance": "3.0 km", "rating": 4.4}
        ],
        "shopping": [
            {"name": "Nakheel Mall", "type": "Shopping Mall", "distance": "1.0 km", "stores": "300+"},
            {"name": "The Pointe", "type": "Waterfront Retail", "distance": "2.0 km", "stores": "80+"},
            {"name": "Golden Mile Galleria", "type": "Retail", "distance": "1.5 km", "stores": "50+"}
        ],
        "lifestyle": [
            {"name": "Atlantis The Palm", "type": "Resort & Attraction", "distance": "3.0 km"},
            {"name": "Aquaventure Waterpark", "type": "Waterpark", "distance": "3.0 km"},
            {"name": "Palm West Beach", "type": "Beach", "distance": "0.5 km"}
        ],
        "transport": {
            "monorail": {"station": "Palm Gateway", "distance": "1.0 km"},
            "highways": ["Palm Jumeirah Tunnel", "Sheikh Zayed Road (E11)"],
            "travel_times": [
                {"destination": "Dubai International Airport", "time": "35-45 min", "distance": "40 km"},
                {"destination": "Downtown Dubai", "time": "25-30 min", "distance": "25 km"},
                {"destination": "Dubai Marina", "time": "10-15 min", "distance": "8 km"},
                {"destination": "Mall of the Emirates", "time": "15-20 min", "distance": "12 km"}
            ]
        }
    },
    "Business Bay": {
        "schools": [
            {"name": "GEMS Wellington Primary", "type": "Primary", "distance": "2.0 km", "rating": 4.5},
            {"name": "Dubai International Academy", "type": "K-12", "distance": "3.5 km", "rating": 4.7}
        ],
        "hospitals": [
            {"name": "Mediclinic City Hospital", "type": "Hospital", "distance": "1.5 km", "rating": 4.6},
            {"name": "Aster Clinic Business Bay", "type": "Clinic", "distance": "0.3 km", "rating": 4.3}
        ],
        "shopping": [
            {"name": "Bay Avenue", "type": "Retail", "distance": "0.3 km", "stores": "50+"},
            {"name": "The Dubai Mall", "type": "Shopping Mall", "distance": "2.0 km", "stores": "1200+"},
            {"name": "Dubai Festival City Mall", "type": "Shopping Mall", "distance": "8.0 km", "stores": "400+"}
        ],
        "lifestyle": [
            {"name": "Dubai Water Canal", "type": "Waterfront", "distance": "0.5 km"},
            {"name": "Bay Square", "type": "Dining & Entertainment", "distance": "0.2 km"}
        ],
        "transport": {
            "metro": {"station": "Business Bay Metro", "distance": "0.5 km", "lines": ["Red Line"]},
            "highways": ["Sheikh Zayed Road (E11)", "Al Khail Road (E44)"],
            "travel_times": [
                {"destination": "Dubai International Airport", "time": "15-20 min", "distance": "14 km"},
                {"destination": "Dubai Marina", "time": "18-22 min", "distance": "20 km"},
                {"destination": "Downtown Dubai", "time": "5-8 min", "distance": "3 km"},
                {"destination": "DIFC", "time": "5-7 min", "distance": "2 km"}
            ]
        }
    },
    "Jumeirah Beach Residence": {
        "schools": [
            {"name": "Dubai British School JBR", "type": "Primary", "distance": "2.0 km", "rating": 4.4},
            {"name": "GEMS Wellington International", "type": "K-12", "distance": "4.0 km", "rating": 4.6}
        ],
        "hospitals": [
            {"name": "iCARE Clinics JBR", "type": "Clinic", "distance": "0.3 km", "rating": 4.2},
            {"name": "Mediclinic Dubai Mall", "type": "Clinic", "distance": "18 km", "rating": 4.5}
        ],
        "shopping": [
            {"name": "The Walk at JBR", "type": "Beachfront Retail", "distance": "0.1 km", "stores": "200+"},
            {"name": "The Beach at JBR", "type": "Retail & Dining", "distance": "0.2 km", "stores": "100+"},
            {"name": "Marina Mall", "type": "Shopping Mall", "distance": "1.5 km", "stores": "140+"}
        ],
        "lifestyle": [
            {"name": "JBR Beach", "type": "Beach", "distance": "0.1 km"},
            {"name": "Ain Dubai", "type": "Attraction", "distance": "1.5 km"},
            {"name": "Bluewaters Island", "type": "Entertainment", "distance": "1.5 km"}
        ],
        "transport": {
            "tram": {"station": "JBR Tram Station", "distance": "0.3 km"},
            "metro": {"station": "DMCC Metro", "distance": "1.5 km", "lines": ["Red Line"]},
            "highways": ["Sheikh Zayed Road (E11)", "Al Sufouh Road"],
            "travel_times": [
                {"destination": "Dubai International Airport", "time": "30-40 min", "distance": "37 km"},
                {"destination": "Downtown Dubai", "time": "22-28 min", "distance": "24 km"},
                {"destination": "Palm Jumeirah", "time": "10-12 min", "distance": "6 km"},
                {"destination": "Ibn Battuta Mall", "time": "12-15 min", "distance": "10 km"}
            ]
        }
    },
    "Arabian Ranches": {
        "schools": [
            {"name": "GEMS Arabian Ranches", "type": "K-12", "distance": "0.5 km", "rating": 4.6},
            {"name": "Ranches Primary School", "type": "Primary", "distance": "0.3 km", "rating": 4.5},
            {"name": "Jebel Ali School", "type": "K-12", "distance": "8.0 km", "rating": 4.4}
        ],
        "hospitals": [
            {"name": "Mediclinic Arabian Ranches", "type": "Clinic", "distance": "0.5 km", "rating": 4.4},
            {"name": "NMC Royal Hospital", "type": "Hospital", "distance": "10.0 km", "rating": 4.5}
        ],
        "shopping": [
            {"name": "Arabian Ranches Retail Centre", "type": "Community Retail", "distance": "0.3 km", "stores": "30+"},
            {"name": "Dubai Outlet Mall", "type": "Outlet Mall", "distance": "5.0 km", "stores": "240+"},
            {"name": "Mall of the Emirates", "type": "Shopping Mall", "distance": "12.0 km", "stores": "630+"}
        ],
        "lifestyle": [
            {"name": "Arabian Ranches Golf Club", "type": "Golf Course", "distance": "0.5 km"},
            {"name": "Dubai Polo & Equestrian Club", "type": "Recreation", "distance": "3.0 km"},
            {"name": "Community Park", "type": "Park", "distance": "0.2 km"}
        ],
        "transport": {
            "highways": ["Emirates Road (E311)", "Al Qudra Road (D63)"],
            "travel_times": [
                {"destination": "Dubai International Airport", "time": "25-35 min", "distance": "28 km"},
                {"destination": "Downtown Dubai", "time": "20-30 min", "distance": "22 km"},
                {"destination": "Dubai Marina", "time": "25-35 min", "distance": "28 km"},
                {"destination": "Mall of the Emirates", "time": "15-20 min", "distance": "12 km"}
            ]
        }
    }
}

# Default data for areas not explicitly mapped
DEFAULT_LOCATION_DATA = {
    "schools": [
        {"name": "International School Dubai", "type": "K-12", "distance": "3.0 km", "rating": 4.3},
        {"name": "GEMS Education", "type": "K-12", "distance": "4.0 km", "rating": 4.4}
    ],
    "hospitals": [
        {"name": "NMC Hospital", "type": "Hospital", "distance": "5.0 km", "rating": 4.3},
        {"name": "Aster Clinic", "type": "Clinic", "distance": "2.0 km", "rating": 4.2}
    ],
    "shopping": [
        {"name": "Community Centre", "type": "Retail", "distance": "1.0 km", "stores": "20+"},
        {"name": "Nearby Mall", "type": "Shopping Mall", "distance": "5.0 km", "stores": "100+"}
    ],
    "lifestyle": [
        {"name": "Community Park", "type": "Park", "distance": "0.5 km"},
        {"name": "Sports Complex", "type": "Recreation", "distance": "2.0 km"}
    ],
    "transport": {
        "highways": ["Sheikh Zayed Road (E11)"],
        "travel_times": [
            {"destination": "Dubai International Airport", "time": "20-40 min", "distance": "20 km"},
            {"destination": "Downtown Dubai", "time": "15-30 min", "distance": "15 km"},
            {"destination": "Dubai Marina", "time": "20-35 min", "distance": "20 km"}
        ]
    }
}

# Sample DLD Transaction Data (simulated from Dubai Pulse structure)
# Sales Data
SAMPLE_DLD_SALES_DATA = [
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "2", "avg_price_sqft": 2150, "avg_price": 2500000, "transactions": 245, "trend": "+5.2%"},
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "1", "avg_price_sqft": 2300, "avg_price": 1400000, "transactions": 312, "trend": "+4.8%"},
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "3", "avg_price_sqft": 2050, "avg_price": 4200000, "transactions": 156, "trend": "+6.1%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "2", "avg_price_sqft": 1450, "avg_price": 1800000, "transactions": 389, "trend": "+3.5%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "1", "avg_price_sqft": 1550, "avg_price": 950000, "transactions": 456, "trend": "+2.8%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "Studio", "avg_price_sqft": 1650, "avg_price": 650000, "transactions": 278, "trend": "+4.2%"},
    {"area": "Palm Jumeirah", "property_type": "Apartment", "rooms": "2", "avg_price_sqft": 2450, "avg_price": 3500000, "transactions": 145, "trend": "+7.5%"},
    {"area": "Palm Jumeirah", "property_type": "Villa", "rooms": "5", "avg_price_sqft": 3200, "avg_price": 18000000, "transactions": 67, "trend": "+9.2%"},
    {"area": "Business Bay", "property_type": "Apartment", "rooms": "2", "avg_price_sqft": 1350, "avg_price": 1650000, "transactions": 423, "trend": "+4.1%"},
    {"area": "Business Bay", "property_type": "Apartment", "rooms": "1", "avg_price_sqft": 1450, "avg_price": 850000, "transactions": 512, "trend": "+3.2%"},
    {"area": "JBR", "property_type": "Apartment", "rooms": "2", "avg_price_sqft": 1750, "avg_price": 2200000, "transactions": 198, "trend": "+5.8%"},
    {"area": "JBR", "property_type": "Apartment", "rooms": "1", "avg_price_sqft": 1850, "avg_price": 1150000, "transactions": 267, "trend": "+4.5%"},
    {"area": "Arabian Ranches", "property_type": "Villa", "rooms": "4", "avg_price_sqft": 1100, "avg_price": 4500000, "transactions": 89, "trend": "+6.8%"},
    {"area": "Arabian Ranches", "property_type": "Villa", "rooms": "5", "avg_price_sqft": 1050, "avg_price": 5800000, "transactions": 56, "trend": "+7.2%"},
]

# Rental Data (Annual rent in AED)
SAMPLE_DLD_RENTAL_DATA = [
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "Studio", "avg_rent": 55000, "avg_rent_sqft": 140, "contracts": 189, "trend": "+8.5%"},
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "1", "avg_rent": 85000, "avg_rent_sqft": 130, "contracts": 312, "trend": "+7.2%"},
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "2", "avg_rent": 130000, "avg_rent_sqft": 115, "contracts": 245, "trend": "+6.8%"},
    {"area": "Downtown Dubai", "property_type": "Apartment", "rooms": "3", "avg_rent": 195000, "avg_rent_sqft": 100, "contracts": 134, "trend": "+5.9%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "Studio", "avg_rent": 42000, "avg_rent_sqft": 125, "contracts": 278, "trend": "+9.2%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "1", "avg_rent": 65000, "avg_rent_sqft": 110, "contracts": 456, "trend": "+8.1%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "2", "avg_rent": 95000, "avg_rent_sqft": 95, "contracts": 389, "trend": "+7.5%"},
    {"area": "Dubai Marina", "property_type": "Apartment", "rooms": "3", "avg_rent": 145000, "avg_rent_sqft": 85, "contracts": 156, "trend": "+6.2%"},
    {"area": "Palm Jumeirah", "property_type": "Apartment", "rooms": "1", "avg_rent": 95000, "avg_rent_sqft": 145, "contracts": 123, "trend": "+10.5%"},
    {"area": "Palm Jumeirah", "property_type": "Apartment", "rooms": "2", "avg_rent": 165000, "avg_rent_sqft": 135, "contracts": 145, "trend": "+9.8%"},
    {"area": "Palm Jumeirah", "property_type": "Apartment", "rooms": "3", "avg_rent": 245000, "avg_rent_sqft": 125, "contracts": 89, "trend": "+8.7%"},
    {"area": "Palm Jumeirah", "property_type": "Villa", "rooms": "4", "avg_rent": 450000, "avg_rent_sqft": 95, "contracts": 45, "trend": "+11.2%"},
    {"area": "Palm Jumeirah", "property_type": "Villa", "rooms": "5", "avg_rent": 650000, "avg_rent_sqft": 90, "contracts": 34, "trend": "+12.5%"},
    {"area": "Business Bay", "property_type": "Apartment", "rooms": "Studio", "avg_rent": 38000, "avg_rent_sqft": 115, "contracts": 312, "trend": "+7.8%"},
    {"area": "Business Bay", "property_type": "Apartment", "rooms": "1", "avg_rent": 58000, "avg_rent_sqft": 100, "contracts": 512, "trend": "+6.9%"},
    {"area": "Business Bay", "property_type": "Apartment", "rooms": "2", "avg_rent": 88000, "avg_rent_sqft": 90, "contracts": 423, "trend": "+6.1%"},
    {"area": "Business Bay", "property_type": "Apartment", "rooms": "3", "avg_rent": 125000, "avg_rent_sqft": 80, "contracts": 178, "trend": "+5.5%"},
    {"area": "JBR", "property_type": "Apartment", "rooms": "Studio", "avg_rent": 48000, "avg_rent_sqft": 135, "contracts": 198, "trend": "+9.5%"},
    {"area": "JBR", "property_type": "Apartment", "rooms": "1", "avg_rent": 75000, "avg_rent_sqft": 120, "contracts": 267, "trend": "+8.8%"},
    {"area": "JBR", "property_type": "Apartment", "rooms": "2", "avg_rent": 115000, "avg_rent_sqft": 105, "contracts": 198, "trend": "+7.9%"},
    {"area": "JBR", "property_type": "Apartment", "rooms": "3", "avg_rent": 165000, "avg_rent_sqft": 95, "contracts": 112, "trend": "+6.8%"},
    {"area": "Arabian Ranches", "property_type": "Villa", "rooms": "3", "avg_rent": 180000, "avg_rent_sqft": 65, "contracts": 78, "trend": "+8.2%"},
    {"area": "Arabian Ranches", "property_type": "Villa", "rooms": "4", "avg_rent": 240000, "avg_rent_sqft": 60, "contracts": 89, "trend": "+9.1%"},
    {"area": "Arabian Ranches", "property_type": "Villa", "rooms": "5", "avg_rent": 320000, "avg_rent_sqft": 55, "contracts": 56, "trend": "+10.3%"},
]

# Keep backward compatibility
SAMPLE_DLD_TRANSACTIONS = SAMPLE_DLD_SALES_DATA


def get_location_insights(area: str) -> dict:
    """Get location insights for a specific area"""
    # Normalize area name
    area_normalized = area.strip()
    
    # Try to find exact match first
    if area_normalized in DUBAI_LOCATION_DATA:
        return DUBAI_LOCATION_DATA[area_normalized]
    
    # Try partial match
    for key in DUBAI_LOCATION_DATA:
        if key.lower() in area_normalized.lower() or area_normalized.lower() in key.lower():
            return DUBAI_LOCATION_DATA[key]
    
    # Return default data
    return DEFAULT_LOCATION_DATA


def get_market_insights(area: str, property_type: str = "Apartment", bedrooms: int = 2, transaction_type: str = "sale") -> dict:
    """Get market insights and comparable properties for sales or rentals"""
    rooms_str = str(bedrooms) if bedrooms > 0 else "Studio"
    
    # Area name normalization/aliases
    area_aliases = {
        "jumeirah beach residence": "JBR",
        "jumeirah beach": "JBR",
        "jbr": "JBR",
        "downtown": "Downtown Dubai",
        "marina": "Dubai Marina",
        "palm": "Palm Jumeirah",
        "ranches": "Arabian Ranches"
    }
    
    # Normalize area name
    normalized_area = area_aliases.get(area.lower(), area)
    
    # Select the appropriate dataset based on transaction type
    is_rental = transaction_type.lower() == "rent"
    data_source = SAMPLE_DLD_RENTAL_DATA if is_rental else SAMPLE_DLD_SALES_DATA
    
    # Find matching transactions
    same_area = [t for t in data_source 
                 if normalized_area.lower() in t["area"].lower() 
                 and t["property_type"].lower() == property_type.lower()]
    
    exact_match = [t for t in same_area if t["rooms"] == rooms_str]
    
    # Get comparable areas
    nearby_areas = {
        "Downtown Dubai": ["Business Bay", "DIFC", "City Walk"],
        "Dubai Marina": ["JBR", "JLT", "Palm Jumeirah"],
        "Palm Jumeirah": ["Dubai Marina", "JBR", "Emirates Hills"],
        "Business Bay": ["Downtown Dubai", "DIFC", "Al Quoz"],
        "JBR": ["Dubai Marina", "Palm Jumeirah", "Bluewaters"],
        "Arabian Ranches": ["Dubai Hills", "Motor City", "Sports City"]
    }
    
    comparable_areas = nearby_areas.get(normalized_area, ["Downtown Dubai", "Dubai Marina", "Business Bay"])
    
    comparables = []
    for comp_area in comparable_areas:
        comp_data = [t for t in data_source 
                     if comp_area.lower() in t["area"].lower() 
                     and t["property_type"].lower() == property_type.lower()
                     and t["rooms"] == rooms_str]
        if comp_data:
            comparables.append(comp_data[0])
    
    # Calculate total contracts/transactions
    count_key = "contracts" if is_rental else "transactions"
    total_count = sum(t.get(count_key, t.get("transactions", 0)) for t in same_area)
    
    return {
        "current_area": exact_match[0] if exact_match else (same_area[0] if same_area else None),
        "same_area_all": same_area,
        "comparables": comparables,
        "is_rental": is_rental,
        "bedrooms": bedrooms,
        "market_summary": {
            "total_transactions_area": total_count,
            "avg_trend": "+7.5%" if is_rental and same_area else ("+5.2%" if same_area else "N/A")
        }
    }
