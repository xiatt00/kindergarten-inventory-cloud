import json
import os
import re
from datetime import datetime
from typing import Any, Dict, List, Optional
from urllib.parse import urlencode
from urllib.request import urlopen

from sqlalchemy.orm import Session

from ..models import InventoryMovement, Item, MedicineBatch, Quote


DEFAULT_GOOGLE_SHEET_ID = "17bM4E1clcJzy8550f2pzK5dyotMAONQlZwKw8kQIbJA"
GOOGLE_SHEET_TABS = ("庫存主檔", "進出入庫紀錄", "比價表", "醫藥用品效期表")


def get_google_sheet_id() -> str:
    return os.environ.get("GOOGLE_SHEET_ID", DEFAULT_GOOGLE_SHEET_ID).strip()


def _parse_gviz_payload(raw: str) -> Dict[str, Any]:
    match = re.search(r"google\.visualization\.Query\.setResponse\((.*)\);?\s*$", raw, re.S)
    if not match:
        raise ValueError("invalid gviz response")
    return json.loads(match.group(1))


def _fetch_sheet_rows(sheet_id: str, sheet_name: str) -> List[Dict[str, Any]]:
    query = urlencode({"sheet": sheet_name, "tqx": "out:json"})
    url = f"https://docs.google.com/spreadsheets/d/{sheet_id}/gviz/tq?{query}"
    with urlopen(url, timeout=20) as response:
        raw = response.read().decode("utf-8")
    payload = _parse_gviz_payload(raw)
    table = payload.get("table", {})
    cols = table.get("cols", [])
    rows = table.get("rows", [])
    headers = [col.get("label") or col.get("id") or f"col_{idx}" for idx, col in enumerate(cols)]
    col_types = [col.get("type") for col in cols]

    parsed_rows: List[Dict[str, Any]] = []
    for row in rows:
        cells = row.get("c", [])
        parsed: Dict[str, Any] = {}
        for idx, header in enumerate(headers):
            cell = cells[idx] if idx < len(cells) else None
            parsed[header] = _cell_to_value(cell, col_types[idx] if idx < len(col_types) else None)
        parsed_rows.append(parsed)
    return parsed_rows


def _cell_to_value(cell: Optional[Dict[str, Any]], col_type: Optional[str]) -> Any:
    if not cell:
        return None
    value = cell.get("v")
    formatted = cell.get("f")
    if col_type == "date":
        if formatted:
            return formatted
        if isinstance(value, str) and value.startswith("Date("):
            parts = value[5:-1].split(",")
            year = int(parts[0])
            month = int(parts[1]) + 1
            day = int(parts[2])
            return f"{year:04d}-{month:02d}-{day:02d}"
    return value


def _as_text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def _as_int(value: Any) -> int:
    if value in (None, ""):
        return 0
    if isinstance(value, (int, float)):
        return int(value)
    text = str(value).strip().replace(",", "")
    if not text:
        return 0
    try:
        return int(float(text))
    except ValueError:
        return 0


def _as_bool(value: Any) -> bool:
    text = _as_text(value)
    return text in {"是", "true", "TRUE", "1", "yes", "Y"}


def _as_date(value: Any):
    text = _as_text(value)
    if not text:
        return None
    return datetime.strptime(text, "%Y-%m-%d").date()


def import_google_sheet(db: Session, sheet_id: Optional[str] = None) -> Dict[str, Any]:
    target_sheet_id = (sheet_id or get_google_sheet_id()).strip()
    if not target_sheet_id:
        raise ValueError("missing google sheet id")

    tabs = {name: _fetch_sheet_rows(target_sheet_id, name) for name in GOOGLE_SHEET_TABS}

    db.query(InventoryMovement).delete()
    db.query(Quote).delete()
    db.query(MedicineBatch).delete()
    db.query(Item).delete()
    db.commit()

    item_count = 0
    for row in tabs["庫存主檔"]:
        item_code = _as_text(row.get("品項編號"))
        if not item_code or item_code == "#ERROR!":
            continue
        item = Item(
            item_code=item_code,
            name=_as_text(row.get("品項名稱")),
            category=_as_text(row.get("大分類")),
            subcategory=_as_text(row.get("子分類")),
            detail=_as_text(row.get("次分類")),
            spec=_as_text(row.get("規格/季別")),
            size=_as_text(row.get("尺寸")),
            unit=_as_text(row.get("單位")),
            location=_as_text(row.get("存放位置")),
            safety_low=_as_int(row.get("安全庫存下限")),
            safety_high=_as_int(row.get("安全庫存上限")),
            opening_stock=0,
            requires_quote=_as_bool(row.get("需比價")),
            source=_as_text(row.get("採購來源")),
            supplier="",
            last_price=0,
            purchase_link="",
            note=_as_text(row.get("備註")),
        )
        db.add(item)
        item_count += 1

    db.commit()

    item_map = {item.item_code: item.id for item in db.query(Item).all()}

    movement_count = 0
    for row in tabs["進出入庫紀錄"]:
        item_id = item_map.get(_as_text(row.get("品項編號")))
        movement_date = _as_date(row.get("日期"))
        movement_type = _as_text(row.get("異動類型"))
        if not item_id or not movement_date or not movement_type:
            continue
        movement = InventoryMovement(
            item_id=item_id,
            movement_date=movement_date,
            movement_type=movement_type,
            qty=_as_int(row.get("數量")),
            purpose=_as_text(row.get("對象/用途")),
            vendor=_as_text(row.get("供應商")),
            unit_price=_as_int(row.get("單價")),
            operator_name=_as_text(row.get("經辦人")),
            note=" | ".join(filter(None, [_as_text(row.get("單號")), _as_text(row.get("備註"))])),
        )
        db.add(movement)
        movement_count += 1

    quote_count = 0
    for row in tabs["比價表"]:
        item_id = item_map.get(_as_text(row.get("品項編號")))
        updated_at = _as_date(row.get("更新時間"))
        platform = _as_text(row.get("平台名稱"))
        if not item_id or not updated_at or not platform:
            continue
        note_parts = [
            _as_text(row.get("備註")),
            f"是否最低價：{_as_text(row.get('是否最低價'))}" if _as_text(row.get("是否最低價")) else "",
            f"最便宜網站：{_as_text(row.get('最便宜網站'))}" if _as_text(row.get("最便宜網站")) else "",
            f"建議採購來源：{_as_text(row.get('建議採購來源'))}" if _as_text(row.get("建議採購來源")) else "",
        ]
        quote = Quote(
            item_id=item_id,
            updated_at=updated_at,
            keyword=_as_text(row.get("查價關鍵字")),
            platform=platform,
            product_name=_as_text(row.get("商品名稱")),
            link=_as_text(row.get("商品頁連結")),
            unit=_as_text(row.get("報價單位")),
            price=_as_int(row.get("單價")),
            shipping=_as_int(row.get("運費")),
            min_qty=_as_int(row.get("最低採購量")),
            lead_time=_as_int(row.get("交期(天)")),
            note=" | ".join(filter(None, note_parts)),
            source_type="sheet",
        )
        db.add(quote)
        quote_count += 1

    batch_count = 0
    for row in tabs["醫藥用品效期表"]:
        item_id = item_map.get(_as_text(row.get("品項編號")))
        received_date = _as_date(row.get("進貨日期"))
        expiry_date = _as_date(row.get("到期日"))
        batch_code = _as_text(row.get("批次編號"))
        if not item_id or not received_date or not expiry_date or not batch_code:
            continue
        batch = MedicineBatch(
            item_id=item_id,
            batch_code=batch_code,
            manufacture_date=None,
            received_date=received_date,
            expiry_date=expiry_date,
            qty=_as_int(row.get("批次數量")),
            used_qty=_as_int(row.get("已使用量")),
            note=" | ".join(filter(None, [_as_text(row.get("存放位置")), _as_text(row.get("備註"))])),
        )
        db.add(batch)
        batch_count += 1

    db.commit()

    return {
        "ok": True,
        "sheet_id": target_sheet_id,
        "items": item_count,
        "movements": movement_count,
        "quotes": quote_count,
        "medicine_batches": batch_count,
    }
