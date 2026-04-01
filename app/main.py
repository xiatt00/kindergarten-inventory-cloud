import os
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .bootstrap import initialize_if_empty
from .database import Base, engine
from .routers import compare, dashboard, google_sheet, items, medicine, movements, quotes


app = FastAPI(title="Kindergarten Inventory Cloud MVP")

cors_origins = [origin.strip() for origin in os.environ.get("CORS_ORIGINS", "*").split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)


@app.on_event("startup")
def bootstrap_data() -> None:
    db = Session(bind=engine)
    try:
        initialize_if_empty(db)
    finally:
        db.close()

app.include_router(dashboard.router, prefix="/api")
app.include_router(compare.router, prefix="/api")
app.include_router(google_sheet.router, prefix="/api")
app.include_router(items.router, prefix="/api")
app.include_router(movements.router, prefix="/api")
app.include_router(quotes.router, prefix="/api")
app.include_router(medicine.router, prefix="/api")


@app.get("/health")
def health():
    return {"ok": True, "service": "kindergarten-inventory-cloud"}


def _find_frontend_dir() -> Optional[Path]:
    current = Path(__file__).resolve()
    candidates = [
        current.parents[3] / "01_系統前端",
        current.parents[3],
        current.parents[2] / "frontend_static",
    ]
    for candidate in candidates:
        if (candidate / "index.html").exists():
            return candidate
    return None


frontend_dir = _find_frontend_dir()
if frontend_dir:
    app.mount("/", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")
