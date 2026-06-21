from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.chunk import Chunk
from app.services.embeddings import embed_texts


async def retrieve_chunks(
    db: AsyncSession,
    client_id: UUID,
    query: str,
    top_k: int = settings.TOP_K_RETRIEVAL,
) -> list[Chunk]:
    """Retrieve top-k chunks for a client by cosine similarity to the query."""
    embeddings = await embed_texts([query])
    query_embedding = embeddings[0]

    stmt = (
        select(Chunk)
        .join(Chunk.document)
        .where(Chunk.document.has(client_id=client_id))
        .order_by(Chunk.embedding.cosine_distance(query_embedding))
        .limit(top_k)
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())
