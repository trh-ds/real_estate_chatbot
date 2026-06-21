from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.models.client import Client
from app.models.document import Document, DocumentStatus
from app.schemas import DocumentOut
from app.services.chunking import chunk_pdf_content
from app.services.embeddings import embed_texts

router = APIRouter(prefix="/clients/{client_id}/documents", tags=["documents"])


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    client_id: UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    """Upload a PDF, extract text, chunk it, and store embeddings for a client."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    client = await db.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    document = Document(
        client_id=client_id,
        filename=file.filename,
        status=DocumentStatus.PROCESSING,
    )
    db.add(document)
    await db.commit()
    await db.refresh(document)

    try:
        pdf_bytes = await file.read()
        chunks = chunk_pdf_content(pdf_bytes)

        if not chunks:
            document.status = DocumentStatus.FAILED
            await db.commit()
            raise HTTPException(status_code=400, detail="No text could be extracted from the PDF")

        embeddings = await embed_texts([c["content"] for c in chunks])

        from app.models.chunk import Chunk

        for chunk_data, embedding in zip(chunks, embeddings):
            db.add(
                Chunk(
                    document_id=document.id,
                    content=chunk_data["content"],
                    embedding=embedding,
                    page_ref=chunk_data.get("page_ref"),
                )
            )

        document.status = DocumentStatus.READY
        await db.commit()
        await db.refresh(document)
        return document

    except HTTPException:
        raise
    except Exception as exc:
        document.status = DocumentStatus.FAILED
        await db.commit()
        raise HTTPException(status_code=500, detail=f"Document processing failed: {exc}") from exc
