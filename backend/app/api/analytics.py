from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import GetCurrentClient
from app.core.db import get_db
from app.models.client import Client
from app.models.event import Event
from app.models.lead import Lead
from app.models.message import Message
from app.schemas import AnalyticsOut

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/me", response_model=AnalyticsOut)
async def get_my_analytics(
    client: Client = Depends(GetCurrentClient),
    db: AsyncSession = Depends(get_db),
):
    total_chats_result = await db.execute(
        select(func.count(Event.id)).where(
            Event.client_id == client.id,
            Event.type == "chat_started",
        )
    )
    total_chats = total_chats_result.scalar() or 0

    total_messages_result = await db.execute(
        select(func.count(Message.id))
        .join(Message.conversation)
        .where(Message.conversation.has(client_id=client.id))
    )
    total_messages = total_messages_result.scalar() or 0

    total_leads_result = await db.execute(
        select(func.count(Lead.id)).where(Lead.client_id == client.id)
    )
    total_leads = total_leads_result.scalar() or 0

    recent_questions_result = await db.execute(
        select(Message.content)
        .join(Message.conversation)
        .where(
            Message.conversation.has(client_id=client.id),
            Message.role == "user",
        )
        .order_by(desc(Message.created_at))
        .limit(10)
    )
    top_questions = [q for q in recent_questions_result.scalars().all()]

    messages_remaining = max(0, client.message_cap - client.messages_used)

    return AnalyticsOut(
        total_chats=total_chats,
        total_messages=total_messages,
        total_leads=total_leads,
        messages_remaining=messages_remaining,
        top_questions=top_questions,
    )


@router.get("/{client_id}", response_model=AnalyticsOut)
async def get_analytics_by_client(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Public demo endpoint for analytics (no auth required for trial)."""
    client = await db.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    total_chats_result = await db.execute(
        select(func.count(Event.id)).where(
            Event.client_id == client.id,
            Event.type == "chat_started",
        )
    )
    total_chats = total_chats_result.scalar() or 0

    total_messages_result = await db.execute(
        select(func.count(Message.id))
        .join(Message.conversation)
        .where(Message.conversation.has(client_id=client.id))
    )
    total_messages = total_messages_result.scalar() or 0

    total_leads_result = await db.execute(
        select(func.count(Lead.id)).where(Lead.client_id == client.id)
    )
    total_leads = total_leads_result.scalar() or 0

    recent_questions_result = await db.execute(
        select(Message.content)
        .join(Message.conversation)
        .where(
            Message.conversation.has(client_id=client.id),
            Message.role == "user",
        )
        .order_by(desc(Message.created_at))
        .limit(10)
    )
    top_questions = [q for q in recent_questions_result.scalars().all()]

    messages_remaining = max(0, client.message_cap - client.messages_used)

    return AnalyticsOut(
        total_chats=total_chats,
        total_messages=total_messages,
        total_leads=total_leads,
        messages_remaining=messages_remaining,
        top_questions=top_questions,
    )
