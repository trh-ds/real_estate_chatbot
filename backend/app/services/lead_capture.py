import re
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.conversation import Conversation
from app.models.lead import Lead
from app.models.message import Message


def _extract_phone(text: str) -> str | None:
    """Crude India-style phone extractor. Returns last 10-digit match or None."""
    digits = re.sub(r"\D", "", text)
    # Keep the last 10 digits if the number looks like a phone
    if len(digits) >= 10:
        return digits[-10:]
    return None


def _looks_like_contact_sharing(text: str) -> bool:
    lowered = text.lower()
    indicators = [
        "my name is",
        "my phone",
        "my number",
        "contact me",
        "reach me",
        "call me",
        "whatsapp me",
        "here is my",
    ]
    return any(ind in lowered for ind in indicators)


async def try_capture_lead(
    db: AsyncSession,
    client_id: UUID,
    conversation: Conversation,
    user_message: str,
    assistant_reply: str,
) -> Lead | None:
    """
    Naive rule-based lead capture.

    Fires when the user explicitly shares contact-style information and no lead
    has been captured yet for this conversation.
    """
    from sqlalchemy import select

    existing = await db.execute(select(Lead).where(Lead.conversation_id == conversation.id))
    if existing.scalar_one_or_none():
        return None

    if not _looks_like_contact_sharing(user_message):
        return None

    phone = _extract_phone(user_message)
    name = None

    # Very simple name extraction heuristic
    if "my name is" in user_message.lower():
        remainder = user_message.lower().split("my name is", 1)[1].strip()
        name = remainder.split(",")[0].split("\n")[0].strip().title()

    lead = Lead(
        client_id=client_id,
        conversation_id=conversation.id,
        name=name,
        phone=phone,
    )
    db.add(lead)
    await db.flush()
    await db.refresh(lead)
    return lead


async def maybe_ask_for_lead(
    db: AsyncSession,
    conversation: Conversation,
    exchange_count: int,
) -> str | None:
    """
    Return a natural lead-capture nudge after a few exchanges if no lead exists.

    exchange_count: number of completed user/assistant pairs in this conversation.
    """
    from sqlalchemy import select

    existing = await db.execute(select(Lead).where(Lead.conversation_id == conversation.id))
    if existing.scalar_one_or_none():
        return None

    # Ask after the 2nd or 3rd exchange, but only once.
    if exchange_count not in (2, 3):
        return None

    # Check we haven't already asked by scanning assistant messages.
    result = await db.execute(
        select(Message).where(
            Message.conversation_id == conversation.id,
            Message.role == "assistant",
        )
    )
    asked_already = any(
        "phone" in (msg.content or "").lower() or "site visit" in (msg.content or "").lower()
        for msg in result.scalars().all()
    )
    if asked_already:
        return None

    return (
        "If you'd like, share your name and phone number and I can have our team "
        "send you the full payment plan or schedule a site visit."
    )
