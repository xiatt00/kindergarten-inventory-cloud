from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class ItemBase(BaseModel):
    item_code: str
    name: str
    category: str
    subcategory: str = ""
    detail: str = ""
    spec: str = ""
    size: str = ""
    unit: str
    location: str = ""
    safety_low: int = 0
    safety_high: int = 0
    opening_stock: int = 0
    requires_quote: bool = False
    source: str = ""
    supplier: str = ""
    last_price: int = 0
    purchase_link: str = ""
    note: str = ""


class ItemCreate(ItemBase):
    pass


class ItemRead(ItemBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MovementBase(BaseModel):
    item_id: int
    movement_date: date
    movement_type: str
    qty: int
    purpose: str = ""
    vendor: str = ""
    unit_price: int = 0
    operator_name: str = ""
    note: str = ""


class MovementCreate(MovementBase):
    pass


class MovementRead(MovementBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class QuoteBase(BaseModel):
    item_id: int
    updated_at: date
    keyword: str = ""
    platform: str
    product_name: str = ""
    link: str = ""
    unit: str = ""
    price: int = 0
    shipping: int = 0
    min_qty: int = 0
    lead_time: int = 0
    note: str = ""
    source_type: str = "manual"


class QuoteCreate(QuoteBase):
    pass


class QuoteRead(QuoteBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class MedicineBatchBase(BaseModel):
    item_id: int
    batch_code: str
    manufacture_date: Optional[date] = None
    received_date: date
    expiry_date: date
    qty: int
    used_qty: int = 0
    note: str = ""


class MedicineBatchCreate(MedicineBatchBase):
    pass


class MedicineBatchRead(MedicineBatchBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
