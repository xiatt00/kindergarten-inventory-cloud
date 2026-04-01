from collections import defaultdict
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import InventoryMovement, Item, MedicineBatch


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(db: Session = Depends(get_db)):
    today = date.today()
    items = db.query(Item).order_by(Item.category, Item.name).all()
    movements = db.query(InventoryMovement).all()
    batches = db.query(MedicineBatch).all()

    movement_map = defaultdict(int)
    for movement in movements:
        signed_qty = movement.qty if movement.movement_type in ("入庫", "調整") else -movement.qty
        movement_map[movement.item_id] += signed_qty

    category_map = defaultdict(lambda: {"count": 0, "urgent": 0, "low": 0, "stock": 0})
    urgent = 0
    low = 0
    for item in items:
        current_stock = int(item.opening_stock or 0) + movement_map.get(item.id, 0)
        if current_stock == 0 or (item.safety_low > 0 and current_stock <= max(0, item.safety_low - 1)):
            status = "需立即補貨"
            urgent += 1
        elif current_stock <= int(item.safety_low or 0):
            status = "庫存偏低"
            low += 1
        else:
            status = "正常"

        bucket = category_map[item.category]
        bucket["count"] += 1
        bucket["stock"] += current_stock
        if status == "需立即補貨":
            bucket["urgent"] += 1
        elif status == "庫存偏低":
            bucket["low"] += 1

    expiring = 0
    expired = 0
    for batch in batches:
        remaining_qty = int(batch.qty or 0) - int(batch.used_qty or 0)
        if remaining_qty <= 0:
            continue
        if batch.expiry_date < today:
            expired += 1
        elif (batch.expiry_date - today).days <= 30:
            expiring += 1

    return {
        "total_items": len(items),
        "urgent_count": urgent,
        "low_count": low,
        "expiring_count": expiring,
        "expired_count": expired,
        "categories": [{"category": key, **value} for key, value in category_map.items()],
    }
