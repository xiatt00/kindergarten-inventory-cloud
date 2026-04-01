from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Quote
from ..schemas import QuoteCreate, QuoteRead


router = APIRouter(prefix="/quotes", tags=["quotes"])


@router.get("", response_model=list[QuoteRead])
def list_quotes(db: Session = Depends(get_db)):
    return db.query(Quote).order_by(Quote.updated_at.desc()).all()


@router.post("", response_model=QuoteRead)
def create_quote(payload: QuoteCreate, db: Session = Depends(get_db)):
    quote = Quote(**payload.model_dump())
    db.add(quote)
    db.commit()
    db.refresh(quote)
    return quote


@router.put("/{quote_id}", response_model=QuoteRead)
def update_quote(quote_id: int, payload: QuoteCreate, db: Session = Depends(get_db)):
    quote = db.get(Quote, quote_id)
    if not quote:
        raise HTTPException(status_code=404, detail="quote not found")
    for key, value in payload.model_dump().items():
        setattr(quote, key, value)
    db.commit()
    db.refresh(quote)
    return quote


@router.delete("/{quote_id}")
def delete_quote(quote_id: int, db: Session = Depends(get_db)):
    quote = db.get(Quote, quote_id)
    if not quote:
        raise HTTPException(status_code=404, detail="quote not found")
    db.delete(quote)
    db.commit()
    return {"ok": True, "id": quote_id}
