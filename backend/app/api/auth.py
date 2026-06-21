from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import get_db
from app.models.client import Client
from app.schemas import ClientCreate, ClientOut

router = APIRouter(prefix="/auth", tags=["auth"])

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def _hash_password(password: str) -> str:
    return pwd_context.hash(password)


def _verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def _create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


async def _get_current_client(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: AsyncSession = Depends(get_db),
) -> Client:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        client_id: str | None = payload.get("sub")
        if client_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    result = await db.execute(select(Client).where(Client.id == client_id))
    client = result.scalar_one_or_none()
    if client is None:
        raise credentials_exception
    return client


@router.post("/register-demo", response_model=ClientOut, status_code=status.HTTP_201_CREATED)
async def register_demo(payload: ClientCreate, db: AsyncSession = Depends(get_db)):
    """Demo-only endpoint to create a client without authentication."""
    existing = await db.execute(
        select(Client).where((Client.slug == payload.slug) | (Client.owner_email == payload.owner_email))
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Slug or email already in use")

    client = Client(
        name=payload.name,
        slug=payload.slug,
        bot_name=payload.bot_name,
        owner_email=str(payload.owner_email),
        hashed_password=_hash_password(payload.password),
        brand_color=payload.brand_color,
        logo_url=payload.logo_url,
        message_cap=payload.message_cap,
        trial_expires_at=datetime.now(timezone.utc) + timedelta(days=payload.trial_days),
    )
    db.add(client)
    await db.commit()
    await db.refresh(client)
    return client


@router.post("/login")
async def login(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Client).where(Client.owner_email == form_data.username))
    client = result.scalar_one_or_none()
    if not client or not _verify_password(form_data.password, client.hashed_password):
        raise HTTPException(status_code=400, detail="Invalid credentials")

    access_token = _create_access_token({"sub": str(client.id)})
    return {"access_token": access_token, "token_type": "bearer"}


GetCurrentClient = Annotated[Client, Depends(_get_current_client)]
