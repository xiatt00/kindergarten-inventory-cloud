from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import MedicineBatch
from ..schemas import MedicineBatchCreate, MedicineBatchRead


router = APIRouter(prefix="/medicine-batches", tags=["medicine-batches"])


@router.get("", response_model=list[MedicineBatchRead])
def list_batches(db: Session = Depends(get_db)):
    return db.query(MedicineBatch).order_by(MedicineBatch.expiry_date.asc()).all()


@router.post("", response_model=MedicineBatchRead)
def create_batch(payload: MedicineBatchCreate, db: Session = Depends(get_db)):
    batch = MedicineBatch(**payload.model_dump())
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch


@router.put("/{batch_id}", response_model=MedicineBatchRead)
def update_batch(batch_id: int, payload: MedicineBatchCreate, db: Session = Depends(get_db)):
    batch = db.get(MedicineBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="medicine batch not found")
    for key, value in payload.model_dump().items():
        setattr(batch, key, value)
    db.commit()
    db.refresh(batch)
    return batch


@router.delete("/{batch_id}")
def delete_batch(batch_id: int, db: Session = Depends(get_db)):
    batch = db.get(MedicineBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="medicine batch not found")
    db.delete(batch)
    db.commit()
    return {"ok": True, "id": batch_id}
