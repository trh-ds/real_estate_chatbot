import httpx

from app.core.config import settings

MISTRAL_CHAT_URL = "https://api.mistral.ai/v1/chat/completions"

_SYSTEM_PROMPT = """You are a helpful real estate assistant answering buyer questions.
You must answer ONLY from the provided document excerpts.
If the answer is not in the excerpts, say exactly: "I don't have that information."
Never make up prices, possession dates, amenities, RERA numbers, or other facts.
Keep answers concise (2–4 sentences). When relevant, mention the source page or document section.
"""


def _build_user_prompt(query: str, chunks: list[dict]) -> str:
    context = "\n\n---\n\n".join(
        f"[Page {chunk.get('page_ref', '?')}]: {chunk['content']}" for chunk in chunks
    )
    return f"Document excerpts:\n\n{context}\n\nQuestion: {query}\n\nAnswer:"


async def generate_answer(query: str, chunks: list[dict]) -> str:
    """Call Mistral API with a grounding-only prompt via raw HTTP."""
    if not chunks:
        return "I don't have that information."

    headers = {
        "Authorization": f"Bearer {settings.MISTRAL_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.MISTRAL_CHAT_MODEL,
        "messages": [
            {"role": "system", "content": _SYSTEM_PROMPT},
            {"role": "user", "content": _build_user_prompt(query, chunks)},
        ],
        "temperature": 0.2,
        "max_tokens": 512,
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(MISTRAL_CHAT_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()

    return data["choices"][0]["message"]["content"].strip()
