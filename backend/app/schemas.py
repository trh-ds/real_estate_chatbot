from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ClientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    slug: str = Field(..., min_length=1, max_length=255)
    bot_name: str = Field(..., min_length=1, max_length=100)
    owner_email: EmailStr
    password: str = Field(..., min_length=6)
    brand_color: str = Field(default="#2563EB", pattern=r"^#[0-9A-Fa-f]{6}$")
    logo_url: str | None = None
    message_cap: int = Field(default=50, ge=1)
    trial_days: int = Field(default=7, ge=1)


class ClientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    bot_name: str
    brand_color: str
    logo_url: str | None
    created_at: datetime
    trial_expires_at: datetime
    message_cap: int
    messages_used: int


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str = Field(..., min_length=1, max_length=255)


class ChatResponse(BaseModel):
    reply: str
    sources: list[dict]
    lead_captured: bool = False


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    conversation_id: UUID
    name: str | None
    phone: str | None
    captured_at: datetime


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    filename: str
    status: str
    created_at: datetime


class AnalyticsOut(BaseModel):
    total_chats: int
    total_messages: int
    total_leads: int
    messages_remaining: int | None
    top_questions: list[str]
