from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime
from bson import ObjectId


class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")


class Location(BaseModel):
    city: str
    area: str
    address: Optional[str] = ""


class Agent(BaseModel):
    name: str
    phone: str
    email: EmailStr


class PropertyBase(BaseModel):
    title: str
    description: str
    price: int
    currency: str = "AED"
    type: str  # sale or rent
    property_type: str
    bedrooms: int
    bathrooms: int
    area: int  # sq ft
    location: Location
    features: List[str] = []
    agent: Agent
    featured: bool = False
    verified: bool = True


class PropertyCreate(PropertyBase):
    pass


class PropertyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    price: Optional[int] = None
    type: Optional[str] = None
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area: Optional[int] = None
    location: Optional[Location] = None
    features: Optional[List[str]] = None
    agent: Optional[Agent] = None
    featured: Optional[bool] = None
    verified: Optional[bool] = None


class Property(PropertyBase):
    id: str = Field(alias="_id")
    images: List[str] = []
    posted_date: datetime
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}


class FavoriteCreate(BaseModel):
    user_id: str
    property_id: str


class Favorite(BaseModel):
    id: str = Field(alias="_id")
    user_id: str
    property_id: str
    created_at: datetime

    class Config:
        populate_by_name = True
        json_encoders = {ObjectId: str}


class ValuationRequest(BaseModel):
    city: str
    area: str
    property_type: str
    bedrooms: int
    bathrooms: int
    sqft: int


class ValuationResponse(BaseModel):
    current_value: int
    six_month_forecast: int
    rental_value: int
    price_per_sqft: int
    market_trend: str
    trend_percentage: float


class ContactRequest(BaseModel):
    property_id: str
    name: str
    email: EmailStr
    phone: str
    message: Optional[str] = ""
