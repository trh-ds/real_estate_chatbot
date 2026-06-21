from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.models.client import Client
from app.models.conversation import Conversation
from app.models.event import Event
from app.models.message import Message
from app.schemas import ChatRequest, ChatResponse
from app.services.lead_capture import maybe_ask_for_lead, try_capture_lead
from app.services.llm import generate_answer
from app.services.retrieval import retrieve_chunks

router = APIRouter(prefix="/clients/{client_id}/chat", tags=["chat"])


def _sources_from_chunks(chunks: list) -> list[dict]:
    return [
        {"page": chunk.page_ref, "preview": chunk.content[:200]}
        for chunk in chunks
    ]


async def _enforce_trial_limits(client: Client) -> None:
    if datetime.now(timezone.utc) > client.trial_expires_at:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trial has expired. Please upgrade to continue.",
        )
    if client.messages_used >= client.message_cap:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Message limit reached. Please upgrade to continue.",
        )


@router.post("", response_model=ChatResponse)
async def chat(
    client_id: UUID,
    payload: ChatRequest,
    db: AsyncSession = Depends(get_db),
):
    client = await db.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    await _enforce_trial_limits(client)

    # Get or create conversation
    result = await db.execute(
        select(Conversation).where(
            Conversation.client_id == client_id,
            Conversation.session_id == payload.session_id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        conversation = Conversation(
            client_id=client_id,
            session_id=payload.session_id,
        )
        db.add(conversation)
        await db.flush()
        db.add(
            Event(
                client_id=client_id,
                type="chat_started",
                meta={"session_id": payload.session_id},
            )
        )

    # Persist user message
    db.add(
        Message(
            conversation_id=conversation.id,
            role="user",
            content=payload.message,
        )
    )
    await db.flush()

    # Count user messages for lead-capture timing
    exchange_count_result = await db.execute(
        select(func.count(Message.id)).where(
            Message.conversation_id == conversation.id,
            Message.role == "user",
        )
    )
    exchange_count = exchange_count_result.scalar() or 0

    # Retrieve context
    chunks = await retrieve_chunks(db, client_id, payload.message)
    sources = _sources_from_chunks(chunks)

    # Generate grounded answer
    answer = await generate_answer(payload.message, sources)

    # Try rule-based lead capture first
    lead = await try_capture_lead(db, client_id, conversation, payload.message, answer)
    lead_captured = lead is not None

    # If no lead yet, maybe inject a natural ask after N exchanges
    if not lead_captured:
        nudge = await maybe_ask_for_lead(db, conversation, exchange_count)
        if nudge:
            answer += f"\n\n{nudge}"

    # Persist assistant message
    db.add(
        Message(
            conversation_id=conversation.id,
            role="assistant",
            content=answer,
        )
    )

    # Increment usage
    client.messages_used += 1
    db.add(client)

    # Fire analytics events
    db.add(
        Event(
            client_id=client_id,
            type="question_asked",
            meta={"session_id": payload.session_id, "had_context": len(chunks) > 0},
        )
    )
    if lead_captured:
        db.add(
            Event(
                client_id=client_id,
                type="lead_captured",
                meta={
                    "session_id": payload.session_id,
                    "lead_id": str(lead.id),
                    "phone": lead.phone,
                },
            )
        )

    await db.commit()

    return ChatResponse(
        reply=answer,
        sources=sources,
        lead_captured=lead_captured,
    )
