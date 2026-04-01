CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT DEFAULT '',
  detail TEXT DEFAULT '',
  spec TEXT DEFAULT '',
  size TEXT DEFAULT '',
  unit TEXT NOT NULL,
  location TEXT DEFAULT '',
  safety_low INTEGER DEFAULT 0,
  safety_high INTEGER DEFAULT 0,
  opening_stock INTEGER DEFAULT 0,
  requires_quote INTEGER DEFAULT 0,
  source TEXT DEFAULT '',
  supplier TEXT DEFAULT '',
  last_price INTEGER DEFAULT 0,
  purchase_link TEXT DEFAULT '',
  note TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL,
  movement_date TEXT NOT NULL,
  movement_type TEXT NOT NULL,
  qty INTEGER NOT NULL,
  purpose TEXT DEFAULT '',
  vendor TEXT DEFAULT '',
  unit_price INTEGER DEFAULT 0,
  operator_name TEXT DEFAULT '',
  note TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  keyword TEXT DEFAULT '',
  platform TEXT NOT NULL,
  product_name TEXT DEFAULT '',
  link TEXT DEFAULT '',
  unit TEXT DEFAULT '',
  price INTEGER DEFAULT 0,
  shipping INTEGER DEFAULT 0,
  min_qty INTEGER DEFAULT 0,
  lead_time INTEGER DEFAULT 0,
  note TEXT DEFAULT '',
  source_type TEXT DEFAULT 'manual',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS medicine_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL,
  batch_code TEXT NOT NULL,
  manufacture_date TEXT,
  received_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  qty INTEGER NOT NULL,
  used_qty INTEGER DEFAULT 0,
  note TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);
