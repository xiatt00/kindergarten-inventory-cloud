from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..services.google_sheet_sync import get_google_sheet_id, import_google_sheet


router = APIRouter(prefix="/google-sheet", tags=["google-sheet"])


@router.get("/status")
def google_sheet_status():
    sheet_id = get_google_sheet_id()
    return {
        "ok": True,
        "sheet_id": sheet_id,
        "sheet_url": f"https://docs.google.com/spreadsheets/d/{sheet_id}/edit",
    }


@router.post("/sync")
def sync_google_sheet(sheet_id: str = Query(default=""), db: Session = Depends(get_db)):
    return import_google_sheet(db, sheet_id=sheet_id or None)
