from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import InventoryMovement
from ..schemas import MovementCreate, MovementRead


router = APIRouter(prefix="/movements", tags=["movements"])


@router.get("", response_model=list[MovementRead])
def list_movements(db: Session = Depends(get_db)):
    return db.query(InventoryMovement).order_by(InventoryMovement.movement_date.desc()).all()


@router.post("", response_model=MovementRead)
def create_movement(payload: MovementCreate, db: Session = Depends(get_db)):
    movement = InventoryMovement(**payload.model_dump())
    db.add(movement)
    db.commit()
    db.refresh(movement)
    return movement


@router.put("/{movement_id}", response_model=MovementRead)
def update_movement(movement_id: int, payload: MovementCreate, db: Session = Depends(get_db)):
    movement = db.get(InventoryMovement, movement_id)
    if not movement:
        raise HTTPException(status_code=404, detail="movement not found")
    for key, value in payload.model_dump().items():
        setattr(movement, key, value)
    db.commit()
    db.refresh(movement)
    return movement


@router.delete("/{movement_id}")
def delete_movement(movement_id: int, db: Session = Depends(get_db)):
    movement = db.get(InventoryMovement, movement_id)
    if not movement:
        raise HTTPException(status_code=404, detail="movement not found")
    db.delete(movement)
    db.commit()
    return {"ok": True, "id": movement_id}
