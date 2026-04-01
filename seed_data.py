from datetime import date, timedelta

from app.database import Base, SessionLocal, engine
from app.models import InventoryMovement, Item, MedicineBatch, Quote


def make_item(code, name, category, subcategory, detail, spec, size, unit, location, low, high, opening, requires_quote, source="", note=""):
    return Item(
        item_code=code,
        name=name,
        category=category,
        subcategory=subcategory,
        detail=detail,
        spec=spec,
        size=size,
        unit=unit,
        location=location,
        safety_low=low,
        safety_high=high,
        opening_stock=opening,
        requires_quote=requires_quote,
        source=source,
        supplier=source,
        note=note,
    )


def build_items():
    items = []

    items.extend([
        make_item("KDG-DAILY-001", "書包", "幼生用品", "日常用品", "", "", "", "個", "幼生用品櫃", 10, 30, 18, False),
        make_item("KDG-DAILY-002", "餐袋", "幼生用品", "日常用品", "", "", "", "個", "幼生用品櫃", 10, 30, 22, False),
        make_item("KDG-DAILY-003", "三色碗", "幼生用品", "日常用品", "", "", "", "個", "幼生用品櫃", 20, 60, 42, False),
        make_item("KDG-DAILY-004", "室內鞋", "幼生用品", "日常用品", "", "", "", "雙", "幼生用品櫃", 10, 30, 8, False),
    ])

    uniforms = [
        ("女生", "制服（夏）"),
        ("女生", "制服（冬）"),
        ("女生", "運動服（夏）"),
        ("女生", "運動服（冬）"),
        ("男生", "制服（夏）"),
        ("男生", "制服（冬）"),
        ("男生", "運動服（夏）"),
        ("男生", "運動服（冬）"),
    ]
    for index, (gender, season) in enumerate(uniforms, start=1):
        items.append(
            make_item(
                f"KDG-UNI-{index:03d}",
                f"{gender}{season}",
                "幼生用品",
                "幼生服裝",
                gender,
                season,
                "",
                "套",
                "幼生制服櫃",
                5,
                20,
                6 if index % 2 else 12,
                False,
            )
        )

    staff_items = ["綠T", "白T", "冬季襯衫", "卡其短褲", "白色裙褲", "牛仔長褲", "牛仔長裙"]
    sizes = ["S", "M", "L", "XL", "2XL", "3XL", "4XL"]
    code_num = 1
    for name in staff_items:
        for size in sizes:
            items.append(
                make_item(
                    f"STAFF-{code_num:03d}",
                    name,
                    "員工制服",
                    "制服品項",
                    name,
                    "",
                    size,
                    "件",
                    "員工制服櫃",
                    1,
                    4,
                    3 if size in ("M", "L") else 1,
                    False,
                )
            )
            code_num += 1

    items.extend([
        make_item("CLN-001", "小垃圾袋（紅色）", "清潔用品", "每月底固定發放用品", "", "", "", "捲", "清潔倉庫", 3, 5, 12, True, "酷澎 Coupang", "每班 2 捲"),
        make_item("CLN-002", "中垃圾袋（黃色）", "清潔用品", "每月底固定發放用品", "", "", "", "捲", "清潔倉庫", 7, 10, 14, True, "酷澎 Coupang", "每班 1 捲"),
        make_item("CLN-003", "廁所清潔劑", "清潔用品", "每月底固定發放用品", "", "", "", "罐", "清潔倉庫", 4, 6, 8, True, "酷澎 Coupang", "每班 2 罐"),
        make_item("CLN-004", "漂白水", "清潔用品", "每月底固定發放用品", "", "", "", "罐", "清潔倉庫", 4, 6, 6, True, "酷澎 Coupang", "每班 1 罐"),
        make_item("CLN-005", "香皂", "清潔用品", "每月底固定發放用品", "", "1 條 = 6 塊", "", "條", "清潔倉庫", 2, 3, 3, True, "酷澎 Coupang", "每班 2 塊"),
        make_item("CLN-006", "衛生紙（正方形）", "清潔用品", "每月底固定發放用品", "", "", "", "箱", "清潔倉庫", 2, 4, 5, True, "酷澎 Coupang", "每班 4 包"),
        make_item("CLN-007", "擦手紙", "清潔用品", "清潔備品", "", "", "", "箱", "清潔倉庫", 2, 4, 3, True, "酷澎 Coupang"),
    ])

    items.extend([
        make_item("EVT-001", "活動材料（待新增）", "活動用品", "活動材料", "", "", "", "件", "活動倉", 0, 0, 0, False, "", "預留分類"),
        make_item("EVT-002", "佈置用品（待新增）", "活動用品", "佈置用品", "", "", "", "件", "活動倉", 0, 0, 0, False, "", "預留分類"),
        make_item("EVT-003", "禮品 / 獎勵用品（待新增）", "活動用品", "禮品 / 獎勵用品", "", "", "", "件", "活動倉", 0, 0, 0, False, "", "預留分類"),
        make_item("GEN-001", "辦公用品（待新增）", "總務用品", "辦公用品", "", "", "", "件", "總務室", 0, 0, 0, True, "", "預留分類"),
        make_item("GEN-002", "設備耗材（待新增）", "總務用品", "設備耗材", "", "", "", "件", "總務室", 0, 0, 0, True, "", "預留分類"),
        make_item("GEN-003", "日常總務用品（待新增）", "總務用品", "日常總務用品", "", "", "", "件", "總務室", 0, 0, 0, True, "", "預留分類"),
        make_item("MED-001", "基本醫護用品（待新增）", "醫藥用品", "基本醫護用品", "", "", "", "盒", "保健室", 0, 0, 0, False, "", "需搭配批次與效期管理"),
        make_item("MED-002", "保健防護用品（待新增）", "醫藥用品", "保健防護用品", "", "", "", "盒", "保健室", 0, 0, 0, False, "", "需搭配批次與效期管理"),
    ])

    return items


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        db.query(InventoryMovement).delete()
        db.query(Quote).delete()
        db.query(MedicineBatch).delete()
        db.query(Item).delete()
        db.commit()

        items = build_items()
        db.add_all(items)
        db.commit()

        item_map = {item.item_code: item for item in db.query(Item).all()}
        today = date.today()

        db.add_all([
            InventoryMovement(item_id=item_map["CLN-001"].id, movement_date=today, movement_type="入庫", qty=6, purpose="月補貨", vendor="酷澎 Coupang", unit_price=120, operator_name="王小美", note=""),
            InventoryMovement(item_id=item_map["KDG-DAILY-004"].id, movement_date=today, movement_type="出庫", qty=2, purpose="新生更換", vendor="", unit_price=0, operator_name="李佳玲", note=""),
            InventoryMovement(item_id=item_map["CLN-003"].id, movement_date=today, movement_type="發放", qty=6, purpose="各班級", vendor="", unit_price=0, operator_name="王小美", note="示範資料"),
        ])

        db.add_all([
            Quote(item_id=item_map["CLN-001"].id, updated_at=today, keyword="小垃圾袋 紅色", platform="酷澎 Coupang", product_name="小垃圾袋（紅色）", link="", unit="捲", price=120, min_qty=6, lead_time=3, shipping=0, note="手動比價版", source_type="manual"),
            Quote(item_id=item_map["CLN-001"].id, updated_at=today, keyword="小垃圾袋 紅色", platform="momo", product_name="紅色小垃圾袋", link="", unit="捲", price=115, min_qty=12, lead_time=5, shipping=80, note="手動比價版", source_type="manual"),
            Quote(item_id=item_map["GEN-001"].id, updated_at=today, keyword="辦公用品", platform="PChome", product_name="辦公用品示例", link="", unit="件", price=480, min_qty=5, lead_time=10, shipping=120, note="手動比價版", source_type="manual"),
        ])

        db.add_all([
            MedicineBatch(item_id=item_map["MED-001"].id, batch_code="MED-B202603-01", manufacture_date=None, received_date=today, expiry_date=today + timedelta(days=20), qty=6, used_qty=1, note="示範批次"),
            MedicineBatch(item_id=item_map["MED-002"].id, batch_code="MED-B202601-02", manufacture_date=None, received_date=today - timedelta(days=80), expiry_date=today - timedelta(days=10), qty=4, used_qty=1, note="示範過期"),
        ])
        db.commit()
        print(f"seed completed: {len(items)} items")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
