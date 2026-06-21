from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.models.client import Client
from app.schemas import ClientOut

router = APIRouter(prefix="/clients", tags=["clients"])


@router.get("/slug/{slug}", response_model=ClientOut)
async def get_client_by_slug(slug: str, db: AsyncSession = Depends(get_db)):
    """Public endpoint for the embeddable widget to fetch client branding."""
    result = await db.execute(select(Client).where(Client.slug == slug))
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.get("/{client_id}", response_model=ClientOut)
async def get_client(client_id: str, db: AsyncSession = Depends(get_db)):
    """Public endpoint to fetch client branding by ID."""
    client = await db.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client
