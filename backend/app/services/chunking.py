import io
from typing import NamedTuple

import fitz

from app.core.config import settings


class PageText(NamedTuple):
    page: int
    text: str


def extract_pages_from_pdf(pdf_bytes: bytes) -> list[PageText]:
    """Extract text page-by-page from a digital PDF."""
    pages: list[PageText] = []
    doc = fitz.open(stream=io.BytesIO(pdf_bytes), filetype="pdf")
    try:
        for page_num in range(doc.page_count):
            page = doc.load_page(page_num)
            text = page.get_text("text").strip()
            if text:
                pages.append(PageText(page=page_num + 1, text=text))
    finally:
        doc.close()
    return pages


def chunk_page_text(text: str, chunk_size: int, chunk_overlap: int) -> list[str]:
    """Split a single page's text into overlapping chunks by words."""
    words = text.split()
    if not words:
        return []

    if len(words) <= chunk_size:
        return [" ".join(words)]

    chunks: list[str] = []
    step = chunk_size - chunk_overlap
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunks.append(" ".join(words[start:end]))
        if end == len(words):
            break
        start += step
    return chunks


def chunk_pdf_content(
    pdf_bytes: bytes,
    chunk_size: int = settings.CHUNK_SIZE,
    chunk_overlap: int = settings.CHUNK_OVERLAP,
) -> list[dict]:
    """
    Extract text from PDF and return chunks with page references.

    Returns a list of dicts: {"content": str, "page_ref": int}
    """
    pages = extract_pages_from_pdf(pdf_bytes)
    chunks: list[dict] = []
    for page in pages:
        page_chunks = chunk_page_text(page.text, chunk_size, chunk_overlap)
        for chunk_text in page_chunks:
            chunks.append({"content": chunk_text, "page_ref": page.page})
    return chunks
