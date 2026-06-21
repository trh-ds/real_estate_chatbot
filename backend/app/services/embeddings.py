import asyncio
from functools import lru_cache

from sentence_transformers import SentenceTransformer

from app.core.config import settings


class LocalEmbeddingModel:
    """Singleton wrapper around a local, free sentence-transformers model."""

    def __init__(self, model_name: str = settings.EMBEDDING_MODEL) -> None:
        self._model = SentenceTransformer(model_name)

    def _encode_sync(self, texts: list[str]) -> list[list[float]]:
        embeddings = self._model.encode(texts, convert_to_numpy=True, normalize_embeddings=True)
        return embeddings.tolist()

    async def encode(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        return await asyncio.to_thread(self._encode_sync, texts)


@lru_cache(maxsize=1)
def get_embedder() -> LocalEmbeddingModel:
    return LocalEmbeddingModel()


async def embed_texts(texts: list[str]) -> list[list[float]]:
    return await get_embedder().encode(texts)
