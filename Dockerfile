FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY frontend_static ./frontend_static
COPY seed_data.py ./seed_data.py
COPY sync_google_sheet.py ./sync_google_sheet.py
ENV DATABASE_URL=sqlite:///./kindergarten_inventory.db
EXPOSE 8780
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8780"]
