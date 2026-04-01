#!/bin/zsh
SCRIPT_DIR="${0:A:h}"
cd "$SCRIPT_DIR" || exit 1
PY_BIN="./.venv/bin/python"
if [ ! -x "$PY_BIN" ]; then
  PY_BIN="python3"
fi
export GOOGLE_SHEET_ID="${GOOGLE_SHEET_ID:-17bM4E1clcJzy8550f2pzK5dyotMAONQlZwKw8kQIbJA}"
"$PY_BIN" -m uvicorn app.main:app --host 0.0.0.0 --port 8780 --reload
