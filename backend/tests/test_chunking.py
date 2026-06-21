import fitz

from app.services.chunking import chunk_pdf_content, extract_pages_from_pdf


def _make_pdf(*page_texts: str) -> bytes:
    doc = fitz.open()
    for text in page_texts:
        page = doc.new_page()
        page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def test_extract_pages_returns_text():
    pdf_bytes = _make_pdf("Page one content", "Page two content")
    pages = extract_pages_from_pdf(pdf_bytes)
    assert len(pages) == 2
    assert pages[0].page == 1
    assert "Page one content" in pages[0].text
    assert pages[1].page == 2


def test_chunk_pdf_content_preserves_page_refs():
    pdf_bytes = _make_pdf("This is page one.", "This is page two.")
    chunks = chunk_pdf_content(pdf_bytes, chunk_size=10, chunk_overlap=2)
    assert len(chunks) == 2
    page_refs = {c["page_ref"] for c in chunks}
    assert page_refs == {1, 2}


def test_chunk_page_text_splits_long_text():
    from app.services.chunking import chunk_page_text

    long_text = "word " * 100
    chunks = chunk_page_text(long_text, chunk_size=20, chunk_overlap=5)
    assert len(chunks) > 1
