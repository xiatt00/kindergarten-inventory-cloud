from app.database import SessionLocal
from app.services.google_sheet_sync import import_google_sheet


def main():
    db = SessionLocal()
    try:
        result = import_google_sheet(db)
        print(
            "google sheet sync completed: "
            f"{result['items']} items, "
            f"{result['movements']} movements, "
            f"{result['quotes']} quotes, "
            f"{result['medicine_batches']} medicine batches"
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
