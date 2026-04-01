from sqlalchemy.orm import Session

from .models import Item
from .services.google_sheet_sync import import_google_sheet


def initialize_if_empty(db: Session) -> dict:
    existing_count = db.query(Item).count()
    if existing_count > 0:
        return {"initialized": False, "reason": "items_exist", "count": existing_count}

    result = import_google_sheet(db)
    return {"initialized": True, "source": "google_sheet", **result}
