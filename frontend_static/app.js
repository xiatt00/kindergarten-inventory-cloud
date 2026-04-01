const STORAGE_KEY = "kindergarten_inventory_system_v2";
const APP_STORAGE_MODE = window.APP_STORAGE_MODE || "local";
const APP_API_BASE_URL = (window.APP_API_BASE_URL || "").replace(/\/$/, "");
const GOOGLE_SHEET_PUBLIC_URL = window.GOOGLE_SHEET_PUBLIC_URL || "";

const CATEGORY_ORDER = ["幼生用品", "員工制服", "清潔用品", "活動用品", "總務用品", "醫藥用品"];
const COMPARABLE_CATEGORIES = new Set(["清潔用品", "總務用品"]);
const CATEGORY_ID_PREFIX = {
  "幼生用品": "KDG-AUTO",
  "員工制服": "STAFF-AUTO",
  "清潔用品": "CLN-AUTO",
  "活動用品": "EVT-AUTO",
  "總務用品": "GEN-AUTO",
  "醫藥用品": "MED-AUTO",
};

const AUTO_COMPARE_PLATFORMS = ["酷澎 Coupang", "momo", "PChome", "蝦皮", "其他平台"];

const guideSections = [
  {
    title: "首頁 → 類別細項 → 品項細節",
    body: "首頁只顯示總覽卡片與摘要提醒。點擊類別卡片、立即補貨、庫存偏低、即將到期、已過期，都會進入相對應清單；再點清單中的單一品項，即可進入品項細節頁。",
  },
  {
    title: "安全庫存機制",
    body: "每個品項都保留目前庫存、安全庫存下限、安全庫存上限、庫存狀態、建議補貨量。建議補貨量 = 安全庫存上限 - 目前庫存，若小於 0 則顯示 0。",
  },
  {
    title: "進出入庫",
    body: "支援入庫、出庫、發放、報廢、調整。異動紀錄會自動回算主庫存，並保留最近異動明細給品項細節頁顯示。",
  },
  {
    title: "比價管理",
    body: "目前預設只納入清潔用品與總務用品。系統會顯示同品項最低價前三名，並保留查價關鍵字、平台名稱、商品連結、單價、更新時間、最低價與建議採購來源；若要啟用即時網路比價，需串接後端 API 或自動化查價服務。",
  },
  {
    title: "醫藥用品效期",
    body: "醫藥用品以批次為單位管理，支援批號、到期日、入庫數量、剩餘量與效期狀態。已保留先到期先使用的擴充方向。",
  },
  {
    title: "下訂單擴充",
    body: "品項細節頁已集中顯示採購來源、最近價格、建議補貨量、建議採購來源，可後續直接擴充成快速建立採購單、複製下單資訊與跳轉連結。",
  },
  {
    title: "品項編號",
    body: "新增品項已改為系統自動生成編號，主系統操作畫面不需要手動輸入；Excel 正式版仍保留並顯示品項編號。",
  },
];

const cleaningRules = {
  "小垃圾袋（紅色）": { perClass: 2, unit: "捲" },
  "中垃圾袋（黃色）": { perClass: 1, unit: "捲" },
  "廁所清潔劑": { perClass: 2, unit: "罐" },
  "漂白水": { perClass: 1, unit: "罐" },
  "香皂": { perClass: 2, unit: "塊" },
  "衛生紙（正方形）": { perClass: 4, unit: "包" },
};

const today = () => new Date().toISOString().slice(0, 10);

function addDays(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeText(value) {
  return String(value || "").trim();
}

function createSeedCatalog() {
  const items = [];
  const add = (item) => items.push(item);

  add({ id: "KDG-DAILY-001", name: "書包", category: "幼生用品", subcategory: "日常用品", detail: "", spec: "", size: "", unit: "個", location: "幼生用品櫃", safetyLow: 10, safetyHigh: 30, openingStock: 18, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "" });
  add({ id: "KDG-DAILY-002", name: "餐袋", category: "幼生用品", subcategory: "日常用品", detail: "", spec: "", size: "", unit: "個", location: "幼生用品櫃", safetyLow: 10, safetyHigh: 30, openingStock: 22, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "" });
  add({ id: "KDG-DAILY-003", name: "三色碗", category: "幼生用品", subcategory: "日常用品", detail: "", spec: "", size: "", unit: "個", location: "幼生用品櫃", safetyLow: 20, safetyHigh: 60, openingStock: 42, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "" });
  add({ id: "KDG-DAILY-004", name: "室內鞋", category: "幼生用品", subcategory: "日常用品", detail: "", spec: "", size: "", unit: "雙", location: "幼生用品櫃", safetyLow: 10, safetyHigh: 30, openingStock: 8, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "" });

  const uniforms = [
    ["女生", "制服（夏）"],
    ["女生", "制服（冬）"],
    ["女生", "運動服（夏）"],
    ["女生", "運動服（冬）"],
    ["男生", "制服（夏）"],
    ["男生", "制服（冬）"],
    ["男生", "運動服（夏）"],
    ["男生", "運動服（冬）"],
  ];
  uniforms.forEach((entry, index) => {
    add({
      id: `KDG-UNI-${String(index + 1).padStart(3, "0")}`,
      name: `${entry[0]}${entry[1]}`,
      category: "幼生用品",
      subcategory: "幼生服裝",
      detail: entry[0],
      spec: entry[1],
      size: "",
      unit: "套",
      location: "幼生制服櫃",
      safetyLow: 5,
      safetyHigh: 20,
      openingStock: index % 2 === 0 ? 6 : 12,
      requiresQuote: false,
      source: "",
      supplier: "",
      lastPrice: 0,
      purchaseLink: "",
      note: "",
    });
  });

  const staffItems = ["綠T", "白T", "冬季襯衫", "卡其短褲", "白色裙褲", "牛仔長褲", "牛仔長裙"];
  const sizes = ["S", "M", "L", "XL", "2XL", "3XL", "4XL"];
  let counter = 1;
  staffItems.forEach((name) => {
    sizes.forEach((size) => {
      add({
        id: `STAFF-${String(counter++).padStart(3, "0")}`,
        name,
        category: "員工制服",
        subcategory: "制服品項",
        detail: name,
        spec: "",
        size,
        unit: "件",
        location: "員工制服櫃",
        safetyLow: 1,
        safetyHigh: 4,
        openingStock: size === "M" || size === "L" ? 3 : 1,
        requiresQuote: false,
        source: "",
        supplier: "",
        lastPrice: 0,
        purchaseLink: "",
        note: "",
      });
    });
  });

  add({ id: "CLN-001", name: "小垃圾袋（紅色）", category: "清潔用品", subcategory: "每月底固定發放用品", detail: "", spec: "", size: "", unit: "捲", location: "清潔倉庫", safetyLow: 3, safetyHigh: 5, openingStock: 12, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 120, purchaseLink: "", note: "每班 2 捲" });
  add({ id: "CLN-002", name: "中垃圾袋（黃色）", category: "清潔用品", subcategory: "每月底固定發放用品", detail: "", spec: "", size: "", unit: "捲", location: "清潔倉庫", safetyLow: 7, safetyHigh: 10, openingStock: 14, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 110, purchaseLink: "", note: "每班 1 捲" });
  add({ id: "CLN-003", name: "廁所清潔劑", category: "清潔用品", subcategory: "每月底固定發放用品", detail: "", spec: "", size: "", unit: "罐", location: "清潔倉庫", safetyLow: 4, safetyHigh: 6, openingStock: 8, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 150, purchaseLink: "", note: "每班 2 罐" });
  add({ id: "CLN-004", name: "漂白水", category: "清潔用品", subcategory: "每月底固定發放用品", detail: "", spec: "", size: "", unit: "罐", location: "清潔倉庫", safetyLow: 4, safetyHigh: 6, openingStock: 6, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 95, purchaseLink: "", note: "每班 1 罐" });
  add({ id: "CLN-005", name: "香皂", category: "清潔用品", subcategory: "每月底固定發放用品", detail: "", spec: "1 條 = 6 塊", size: "", unit: "條", location: "清潔倉庫", safetyLow: 2, safetyHigh: 3, openingStock: 3, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 80, purchaseLink: "", note: "每班 2 塊" });
  add({ id: "CLN-006", name: "衛生紙（正方形）", category: "清潔用品", subcategory: "每月底固定發放用品", detail: "", spec: "", size: "", unit: "箱", location: "清潔倉庫", safetyLow: 2, safetyHigh: 4, openingStock: 5, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 520, purchaseLink: "", note: "每班 4 包" });
  add({ id: "CLN-007", name: "擦手紙", category: "清潔用品", subcategory: "清潔備品", detail: "", spec: "", size: "", unit: "箱", location: "清潔倉庫", safetyLow: 2, safetyHigh: 4, openingStock: 3, requiresQuote: true, source: "酷澎 Coupang", supplier: "酷澎 Coupang", lastPrice: 460, purchaseLink: "", note: "" });

  add({ id: "EVT-001", name: "活動材料（待新增）", category: "活動用品", subcategory: "活動材料", detail: "", spec: "", size: "", unit: "件", location: "活動倉", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "預留分類" });
  add({ id: "EVT-002", name: "佈置用品（待新增）", category: "活動用品", subcategory: "佈置用品", detail: "", spec: "", size: "", unit: "件", location: "活動倉", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "預留分類" });
  add({ id: "EVT-003", name: "禮品 / 獎勵用品（待新增）", category: "活動用品", subcategory: "禮品 / 獎勵用品", detail: "", spec: "", size: "", unit: "件", location: "活動倉", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "預留分類" });

  add({ id: "GEN-001", name: "辦公用品（待新增）", category: "總務用品", subcategory: "辦公用品", detail: "", spec: "", size: "", unit: "件", location: "總務室", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: true, source: "", supplier: "", lastPrice: 480, purchaseLink: "", note: "預留分類" });
  add({ id: "GEN-002", name: "設備耗材（待新增）", category: "總務用品", subcategory: "設備耗材", detail: "", spec: "", size: "", unit: "件", location: "總務室", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: true, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "預留分類" });
  add({ id: "GEN-003", name: "日常總務用品（待新增）", category: "總務用品", subcategory: "日常總務用品", detail: "", spec: "", size: "", unit: "件", location: "總務室", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: true, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "預留分類" });

  add({ id: "MED-001", name: "基本醫護用品（待新增）", category: "醫藥用品", subcategory: "基本醫護用品", detail: "", spec: "", size: "", unit: "盒", location: "保健室", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "需搭配批次與效期管理" });
  add({ id: "MED-002", name: "保健防護用品（待新增）", category: "醫藥用品", subcategory: "保健防護用品", detail: "", spec: "", size: "", unit: "盒", location: "保健室", safetyLow: 0, safetyHigh: 0, openingStock: 0, requiresQuote: false, source: "", supplier: "", lastPrice: 0, purchaseLink: "", note: "需搭配批次與效期管理" });

  return items;
}

function createSeedState() {
  return {
    settings: { classCount: 3 },
    ui: {
      currentView: "overview",
      listMode: { type: "category", value: "幼生用品" },
      selectedItemId: "CLN-001",
      editing: { itemId: "", movementId: "", quoteId: "", batchId: "" },
    },
    catalog: createSeedCatalog(),
    movements: [
      { id: uid("TXN"), date: today(), itemId: "CLN-001", type: "進貨", qty: 6, purpose: "月補貨", vendor: "酷澎 Coupang", unitPrice: 120, operator: "王小美", note: "" },
      { id: uid("TXN"), date: today(), itemId: "KDG-DAILY-004", type: "出庫", qty: 2, purpose: "新生更換", vendor: "", unitPrice: 0, operator: "李佳玲", note: "" },
      { id: uid("TXN"), date: today(), itemId: "CLN-003", type: "發放", qty: 6, purpose: "各班級", vendor: "", unitPrice: 0, operator: "王小美", note: "示範資料" },
    ],
    quotes: [
      { id: uid("Q"), updatedAt: today(), itemId: "CLN-001", keyword: "小垃圾袋 紅色", platform: "酷澎 Coupang", productName: "小垃圾袋（紅色）", link: "", unit: "捲", price: 120, minQty: 6, leadTime: 3, shipping: 0, note: "手動比價版" },
      { id: uid("Q"), updatedAt: today(), itemId: "CLN-001", keyword: "小垃圾袋 紅色", platform: "momo", productName: "紅色小垃圾袋", link: "", unit: "捲", price: 115, minQty: 12, leadTime: 5, shipping: 80, note: "手動比價版" },
      { id: uid("Q"), updatedAt: today(), itemId: "GEN-001", keyword: "辦公用品", platform: "PChome", productName: "辦公用品示例", link: "", unit: "件", price: 480, minQty: 5, leadTime: 10, shipping: 120, note: "手動比價版" },
    ],
    medicineBatches: [
      { id: uid("BATCH"), batchCode: "MED-B202603-01", itemId: "MED-001", manufactureDate: "", receivedDate: today(), expiryDate: addDays(20), qty: 6, usedQty: 1, note: "示範批次" },
      { id: uid("BATCH"), batchCode: "MED-B202601-02", itemId: "MED-002", manufactureDate: "", receivedDate: "2026-01-05", expiryDate: addDays(-10), qty: 4, usedQty: 1, note: "示範過期" },
    ],
  };
}

function loadState() {
  if (APP_STORAGE_MODE === "cloud") {
    return sanitizeState(createSeedState());
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return sanitizeState(raw ? JSON.parse(raw) : createSeedState());
  } catch {
    return sanitizeState(createSeedState());
  }
}

let state = loadState();
let dashboardSnapshot = null;
let googleSheetSnapshot = null;

function saveState() {
  if (APP_STORAGE_MODE === "cloud") {
    document.getElementById("storageStatus").textContent = "雲端模式";
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  document.getElementById("storageStatus").textContent = "本機已儲存";
}

function mapCloudItem(item) {
  return {
    id: item.item_code,
    dbId: item.id,
    name: item.name,
    category: item.category,
    subcategory: item.subcategory || "",
    detail: item.detail || "",
    spec: item.spec || "",
    size: item.size || "",
    unit: item.unit,
    location: item.location || "",
    safetyLow: Number(item.safety_low || 0),
    safetyHigh: Number(item.safety_high || 0),
    openingStock: Number(item.opening_stock || 0),
    requiresQuote: Boolean(item.requires_quote),
    source: item.source || "",
    supplier: item.supplier || "",
    lastPrice: Number(item.last_price || 0),
    purchaseLink: item.purchase_link || "",
    note: item.note || "",
  };
}

function resolveCloudItemCode(itemId, itemsByDbId) {
  return itemsByDbId.get(itemId)?.item_code || "";
}

function mapCloudMovement(row, itemsByDbId) {
  return {
    id: String(row.id),
    dbId: row.id,
    date: row.movement_date,
    itemId: resolveCloudItemCode(row.item_id, itemsByDbId),
    type: row.movement_type,
    qty: Number(row.qty || 0),
    purpose: row.purpose || "",
    vendor: row.vendor || "",
    unitPrice: Number(row.unit_price || 0),
    operator: row.operator_name || "",
    note: row.note || "",
  };
}

function mapCloudQuote(row, itemsByDbId) {
  return {
    id: String(row.id),
    dbId: row.id,
    updatedAt: row.updated_at,
    itemId: resolveCloudItemCode(row.item_id, itemsByDbId),
    keyword: row.keyword || "",
    platform: row.platform || "",
    productName: row.product_name || "",
    link: row.link || "",
    unit: row.unit || "",
    price: Number(row.price || 0),
    shipping: Number(row.shipping || 0),
    minQty: Number(row.min_qty || 0),
    leadTime: Number(row.lead_time || 0),
    note: row.note || "",
    sourceType: row.source_type || "manual",
  };
}

function mapCloudBatch(row, itemsByDbId) {
  return {
    id: String(row.id),
    dbId: row.id,
    batchCode: row.batch_code,
    itemId: resolveCloudItemCode(row.item_id, itemsByDbId),
    manufactureDate: row.manufacture_date || "",
    receivedDate: row.received_date,
    expiryDate: row.expiry_date,
    qty: Number(row.qty || 0),
    usedQty: Number(row.used_qty || 0),
    note: row.note || "",
  };
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${APP_API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `API failed: ${response.status}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

function getCatalogDbIdByCode(itemCode) {
  return state.catalog.find((entry) => entry.id === itemCode)?.dbId || null;
}

async function loadCloudState() {
  const [dashboard, items, movements, quotes, medicineBatches] = await Promise.all([
    apiRequest("/dashboard"),
    apiRequest("/items"),
    apiRequest("/movements"),
    apiRequest("/quotes"),
    apiRequest("/medicine-batches"),
  ]);
  dashboardSnapshot = dashboard;
  const itemsByDbId = new Map(items.map((item) => [item.id, item]));
  const selectedFallback = items[0]?.item_code || "";
  state = sanitizeState({
    settings: state.settings || { classCount: 3 },
    ui: {
      ...(state.ui || {}),
      selectedItemId: state.ui?.selectedItemId && items.some((item) => item.item_code === state.ui.selectedItemId)
        ? state.ui.selectedItemId
        : selectedFallback,
    },
    catalog: items.map(mapCloudItem),
    movements: movements.map((row) => mapCloudMovement(row, itemsByDbId)).filter((row) => row.itemId),
    quotes: quotes.map((row) => mapCloudQuote(row, itemsByDbId)).filter((row) => row.itemId),
    medicineBatches: medicineBatches.map((row) => mapCloudBatch(row, itemsByDbId)).filter((row) => row.itemId),
  });
}

async function loadGoogleSheetStatus() {
  if (APP_STORAGE_MODE !== "cloud") return null;
  googleSheetSnapshot = await apiRequest("/google-sheet/status");
  return googleSheetSnapshot;
}

function updateStorageStatus() {
  const statusEl = document.getElementById("storageStatus");
  const hintEl = document.getElementById("storageStatusHint");
  if (APP_STORAGE_MODE === "cloud") {
    statusEl.textContent = googleSheetSnapshot?.sheet_id ? "雲端模式｜Google 試算表已連接" : "雲端模式";
    hintEl.textContent = googleSheetSnapshot?.sheet_url
      ? "目前系統會先從 Google 試算表同步正式資料，再提供前端操作。"
      : "目前系統使用雲端後端資料。";
    return;
  }
  statusEl.textContent = "本機已儲存";
  hintEl.textContent = "資料保存在這台電腦的瀏覽器，適合行政日常單機操作。";
}

async function syncGoogleSheetFromUi() {
  if (APP_STORAGE_MODE !== "cloud") {
    alert("目前不是雲端模式，無法同步 Google 試算表。");
    return;
  }
  const button = document.getElementById("syncGoogleSheetBtn");
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "同步中...";
  try {
    const result = await apiRequest("/google-sheet/sync", { method: "POST" });
    await loadGoogleSheetStatus();
    await loadCloudState();
    renderAll();
    alert(`同步完成：${result.items} 個品項、${result.movements} 筆異動、${result.quotes} 筆比價、${result.medicine_batches} 筆醫藥批次。`);
  } catch (error) {
    console.error(error);
    alert("Google 試算表同步失敗，請確認後端服務與試算表連線是否正常。");
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

function movementSignedQty(movement) {
  if (movement.type === "進貨" || movement.type === "入庫" || movement.type === "調整") return Number(movement.qty);
  return -Number(movement.qty);
}

function dateDiff(dateA, dateB) {
  return Math.floor((new Date(dateA) - new Date(dateB)) / (1000 * 60 * 60 * 24));
}

function currency(value) {
  return Number(value || 0).toLocaleString("zh-TW");
}

function generateNextItemId(category) {
  const prefix = CATEGORY_ID_PREFIX[category] || "ITEM-AUTO";
  const matches = state.catalog
    .map((item) => item.id)
    .filter((id) => String(id || "").startsWith(`${prefix}-`))
    .map((id) => Number(String(id).split("-").pop()) || 0);
  const next = (matches.length ? Math.max(...matches) : 0) + 1;
  return `${prefix}-${String(next).padStart(3, "0")}`;
}

function getItemMap() {
  return new Map(state.catalog.map((item) => [item.id, item]));
}

function getItemQuotes(itemId) {
  return state.quotes
    .filter((quote) => quote.itemId === itemId)
    .map((quote) => ({ ...quote, totalCost: Number(quote.price || 0) + Number(quote.shipping || 0) }))
    .sort((a, b) => a.totalCost - b.totalCost || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

function buildPlatformSearchLink(platform, keyword) {
  const q = encodeURIComponent(keyword || "");
  const links = {
    "酷澎 Coupang": `https://www.coupang.com/np/search?q=${q}`,
    "momo": `https://www.momoshop.com.tw/search/searchShop.jsp?keyword=${q}`,
    "PChome": `https://ecshweb.pchome.com.tw/search/v3.3/?q=${q}`,
    "蝦皮": `https://shopee.tw/search?keyword=${q}`,
    "其他平台": "",
  };
  return links[platform] || "";
}

async function refreshAutoCompare(itemId) {
  const item = state.catalog.find((entry) => entry.id === itemId);
  if (!item || !item.requiresQuote || !isComparableCategory(item.category)) {
    alert("只有清潔用品與總務用品可以執行自動比價。");
    return;
  }
  const endpoint = window.AUTO_COMPARE_ENDPOINT || "";
  if (!endpoint) {
    alert("目前系統已升級成可接自動比價架構，但這個本地靜態版本無法直接抓各購物網站即時價格。若要啟用即時比價，請先提供後端 API / 自動化服務端點。");
    return;
  }

  const keyword = getItemQuotes(itemId)[0]?.keyword || item.name;
  const url = `${endpoint}?itemId=${encodeURIComponent(item.id)}&keyword=${encodeURIComponent(keyword)}&category=${encodeURIComponent(item.category)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Auto compare failed: ${response.status}`);
  }
  const payload = await response.json();
  const entries = Array.isArray(payload?.results) ? payload.results : [];
  let inserted = 0;
  entries.forEach((entry) => {
    const normalized = {
      id: uid("Q"),
      dbId: null,
      updatedAt: entry.updatedAt || today(),
      itemId: item.id,
      keyword: entry.keyword || keyword,
      platform: entry.platform || "其他平台",
      productName: entry.productName || item.name,
      link: entry.link || buildPlatformSearchLink(entry.platform || "其他平台", entry.keyword || keyword),
      unit: entry.unit || item.unit,
      price: Number(entry.price || 0),
      minQty: Number(entry.minQty || 0),
      leadTime: Number(entry.leadTime || 0),
      shipping: Number(entry.shipping || 0),
      note: entry.note || "自動比價",
      sourceType: "auto",
    };
    if (!isDuplicateQuote(normalized)) {
      state.quotes.unshift(normalized);
      inserted += 1;
    }
  });
  if (APP_STORAGE_MODE === "cloud") {
    for (const entry of entries) {
      const normalized = {
        updated_at: entry.updatedAt || today(),
        item_id: item.dbId,
        keyword: entry.keyword || keyword,
        platform: entry.platform || "其他平台",
        product_name: entry.productName || item.name,
        link: entry.link || buildPlatformSearchLink(entry.platform || "其他平台", entry.keyword || keyword),
        unit: entry.unit || item.unit,
        price: Number(entry.price || 0),
        shipping: Number(entry.shipping || 0),
        min_qty: Number(entry.minQty || 0),
        lead_time: Number(entry.leadTime || 0),
        note: entry.note || "自動比價",
        source_type: "auto",
      };
      const duplicateLocal = state.quotes.some((quote) => quote.itemId === item.id
        && quote.platform === normalized.platform
        && (quote.productName || "") === normalized.product_name
        && Number(quote.price || 0) === normalized.price
        && (quote.updatedAt || "") === normalized.updated_at);
      if (!duplicateLocal) {
        await apiRequest("/quotes", { method: "POST", body: JSON.stringify(normalized) });
      }
    }
    await loadCloudState();
  }
  renderAll();
  openItemDetail(item.id);
  alert(inserted ? `已更新 ${inserted} 筆自動比價資料。` : "沒有新的比價資料可更新。");
}

function isComparableCategory(category) {
  return COMPARABLE_CATEGORIES.has(category);
}

function normalizeQuote(quote) {
  return {
    ...quote,
    updatedAt: quote.updatedAt || quote.date || today(),
    platform: quote.platform || quote.vendor || "",
  };
}

function isDuplicateQuote(newQuote, excludeId = "") {
  return state.quotes.some((quote) => {
    const q = normalizeQuote(quote);
    return q.id !== excludeId
      && q.itemId === newQuote.itemId
      && q.platform === newQuote.platform
      && (q.productName || "") === (newQuote.productName || "")
      && (q.link || "") === (newQuote.link || "")
      && Number(q.price || 0) === Number(newQuote.price || 0)
      && (q.updatedAt || "") === (newQuote.updatedAt || "");
  });
}

function itemDupKey(item) {
  return [
    normalizeText(item.category),
    normalizeText(item.subcategory),
    normalizeText(item.detail),
    normalizeText(item.name),
    normalizeText(item.spec),
    normalizeText(item.size),
  ].join("|");
}

function isDuplicateItem(newItem, excludeId = "") {
  const key = itemDupKey(newItem);
  return state.catalog.some((item) => item.id !== excludeId && (item.id === newItem.id || itemDupKey(item) === key));
}

function batchDupKey(batch) {
  return [
    normalizeText(batch.itemId),
    normalizeText(batch.batchCode),
    normalizeText(batch.expiryDate),
  ].join("|");
}

function isDuplicateBatch(newBatch, excludeId = "") {
  const key = batchDupKey(newBatch);
  return state.medicineBatches.some((batch) => batch.id !== excludeId && batchDupKey(batch) === key);
}

function movementDupKey(movement) {
  return [
    normalizeText(movement.date),
    normalizeText(movement.itemId),
    normalizeText(movement.type),
    String(Number(movement.qty || 0)),
    normalizeText(movement.purpose),
    normalizeText(movement.operator),
  ].join("|");
}

function isDuplicateMovement(newMovement, excludeId = "") {
  const key = movementDupKey(newMovement);
  return state.movements.some((movement) => movement.id !== excludeId && movementDupKey(movement) === key);
}

function sanitizeState(inputState) {
  const base = createSeedState();
  const incoming = inputState || base;

  const dedupCatalog = [];
  const catalogKeys = new Set();
  for (const rawItem of (incoming.catalog || base.catalog)) {
    const item = {
      source: "",
      supplier: "",
      lastPrice: 0,
      purchaseLink: "",
      note: "",
      ...rawItem,
    };
    item.requiresQuote = isComparableCategory(item.category) ? Boolean(item.requiresQuote) : false;
    const key = itemDupKey(item);
    if (!catalogKeys.has(key)) {
      catalogKeys.add(key);
      dedupCatalog.push(item);
    }
  }

  const dedupQuotes = [];
  const quoteKeys = new Set();
  for (const rawQuote of (incoming.quotes || base.quotes)) {
    const quote = normalizeQuote(rawQuote);
    const key = [
      normalizeText(quote.itemId),
      normalizeText(quote.platform),
      normalizeText(quote.productName),
      normalizeText(quote.link),
      String(Number(quote.price || 0)),
      normalizeText(quote.updatedAt),
    ].join("|");
    if (!quoteKeys.has(key)) {
      quoteKeys.add(key);
      dedupQuotes.push(quote);
    }
  }

  const dedupBatches = [];
  const batchKeys = new Set();
  for (const rawBatch of (incoming.medicineBatches || base.medicineBatches)) {
    const batch = { manufactureDate: "", ...rawBatch };
    const key = batchDupKey(batch);
    if (!batchKeys.has(key)) {
      batchKeys.add(key);
      dedupBatches.push(batch);
    }
  }

  const dedupMovements = [];
  const movementKeys = new Set();
  for (const rawMovement of (incoming.movements || base.movements)) {
    const movement = { ...rawMovement };
    const key = movementDupKey(movement);
    if (!movementKeys.has(key)) {
      movementKeys.add(key);
      dedupMovements.push(movement);
    }
  }

  return {
    settings: { classCount: Number(incoming.settings?.classCount || base.settings.classCount) },
    ui: {
      currentView: incoming.ui?.currentView || base.ui.currentView,
      listMode: incoming.ui?.listMode || base.ui.listMode,
      selectedItemId: incoming.ui?.selectedItemId || base.ui.selectedItemId,
      editing: {
        itemId: incoming.ui?.editing?.itemId || "",
        movementId: incoming.ui?.editing?.movementId || "",
        quoteId: incoming.ui?.editing?.quoteId || "",
        batchId: incoming.ui?.editing?.batchId || "",
      },
    },
    catalog: dedupCatalog,
    movements: dedupMovements,
    quotes: dedupQuotes,
    medicineBatches: dedupBatches,
  };
}

function getItemBatches(itemId) {
  return state.medicineBatches
    .filter((batch) => batch.itemId === itemId)
    .map((batch) => {
      const remainingQty = Number(batch.qty) - Number(batch.usedQty || 0);
      const remainingDays = dateDiff(batch.expiryDate, today());
      const status = remainingDays < 0 ? "已過期" : remainingDays <= 30 ? "即將到期" : "正常";
      return { ...batch, remainingQty, remainingDays, status };
    })
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

function computeInventoryRows() {
  return state.catalog.map((item) => {
    const relatedMovements = state.movements.filter((movement) => movement.itemId === item.id);
    const netChange = relatedMovements.reduce((sum, movement) => sum + movementSignedQty(movement), 0);
    const currentStock = Number(item.openingStock || 0) + netChange;
    const status = currentStock === 0 || (item.safetyLow > 0 && currentStock <= Math.max(0, item.safetyLow - 1))
      ? "需立即補貨"
      : currentStock <= item.safetyLow
        ? "庫存偏低"
        : "正常";
    const recommendedQty = Math.max(Number(item.safetyHigh || 0) - currentStock, 0);
    const latestQuote = getItemQuotes(item.id)[0];
    return {
      ...item,
      requiresQuote: isComparableCategory(item.category) ? item.requiresQuote : false,
      currentStock,
      status,
      recommendedQty,
      latestQuote,
      recentMovements: relatedMovements.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    };
  }).sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, "zh-Hant"));
}

function computeMedicineRows() {
  const itemMap = getItemMap();
  return state.medicineBatches.map((batch) => {
    const item = itemMap.get(batch.itemId);
    const remainingQty = Number(batch.qty) - Number(batch.usedQty || 0);
    const remainingDays = dateDiff(batch.expiryDate, today());
    const status = remainingDays < 0 ? "已過期" : remainingDays <= 30 ? "即將到期" : "正常";
    return {
      ...batch,
      itemName: item?.name || batch.itemId,
      location: item?.location || "",
      remainingQty,
      remainingDays,
      status,
    };
  }).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

function getSummaries(inventoryRows, medicineRows) {
  const categorySummaries = CATEGORY_ORDER.map((category) => {
    const rows = inventoryRows.filter((row) => row.category === category);
    return {
      key: category,
      title: category,
      count: rows.length,
      urgent: rows.filter((row) => row.status === "需立即補貨").length,
      low: rows.filter((row) => row.status === "庫存偏低").length,
      stock: rows.reduce((sum, row) => sum + row.currentStock, 0),
    };
  });

  return {
    totalItems: inventoryRows.length,
    urgent: inventoryRows.filter((row) => row.status === "需立即補貨"),
    low: inventoryRows.filter((row) => row.status === "庫存偏低"),
    expiring: medicineRows.filter((row) => row.status === "即將到期"),
    expired: medicineRows.filter((row) => row.status === "已過期"),
    categories: categorySummaries,
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function statusChip(status) {
  const cls = status === "正常" ? "status-normal" : status === "庫存偏低" || status === "即將到期" ? "status-low" : "status-urgent";
  return `<span class="status-chip ${cls}">${escapeHtml(status)}</span>`;
}

function renderTable(containerId, columns, rows, emptyMessage = "目前沒有資料") {
  const container = document.getElementById(containerId);
  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
    return;
  }
  const head = columns.map((column) => `<th>${column.label}</th>`).join("");
  const body = rows.map((row) => `<tr>${columns.map((column) => `<td>${column.render ? column.render(row) : escapeHtml(row[column.key])}</td>`).join("")}</tr>`).join("");
  container.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function setActiveView(view) {
  state.ui.currentView = view;
  document.querySelectorAll(".view-section").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.viewTarget === view));
  saveState();
}

function goToList(type, value) {
  state.ui.listMode = { type, value };
  setActiveView("list");
  renderAll();
}

function openItemDetail(itemId) {
  state.ui.selectedItemId = itemId;
  setActiveView("detail");
  renderAll();
}

function buildOverview(inventoryRows, medicineRows) {
  const summary = getSummaries(inventoryRows, medicineRows);
  const summarySource = APP_STORAGE_MODE === "cloud" && dashboardSnapshot
    ? {
        totalItems: dashboardSnapshot.total_items ?? summary.totalItems,
        urgentCount: dashboardSnapshot.urgent_count ?? summary.urgent.length,
        lowCount: dashboardSnapshot.low_count ?? summary.low.length,
        expiringCount: dashboardSnapshot.expiring_count ?? summary.expiring.length,
        expiredCount: dashboardSnapshot.expired_count ?? summary.expired.length,
        categories: CATEGORY_ORDER.map((category) => {
          const found = (dashboardSnapshot.categories || []).find((entry) => entry.category === category);
          return found
            ? { key: category, title: category, count: found.count || 0, urgent: found.urgent || 0, low: found.low || 0, stock: found.stock || 0 }
            : summary.categories.find((entry) => entry.key === category);
        }),
      }
    : {
        totalItems: summary.totalItems,
        urgentCount: summary.urgent.length,
        lowCount: summary.low.length,
        expiringCount: summary.expiring.length,
        expiredCount: summary.expired.length,
        categories: summary.categories,
      };
  document.getElementById("classCountBadge").textContent = `班級數 ${state.settings.classCount}`;
  document.getElementById("kpiGrid").innerHTML = [
    ["總品項數", summarySource.totalItems],
    ["立即補貨", summarySource.urgentCount],
    ["庫存偏低", summarySource.lowCount],
    ["即將到期", summarySource.expiringCount],
    ["已過期", summarySource.expiredCount],
  ].map(([label, value]) => `<button class="kpi-card kpi-click" data-kind="status" data-value="${label}"><span>${label}</span><strong>${value}</strong></button>`).join("");

  document.getElementById("categoryCards").innerHTML = summarySource.categories.map((category) => `
    <button class="category-card" data-kind="category" data-value="${escapeHtml(category.key)}">
      <div>
        <p class="eyebrow">Category</p>
        <h4>${escapeHtml(category.title)}</h4>
      </div>
      <div class="category-metrics">
        <span>品項 ${category.count}</span>
        <span>庫存總量 ${category.stock}</span>
        <span>立即補貨 ${category.urgent}</span>
        <span>庫存偏低 ${category.low}</span>
      </div>
    </button>
  `).join("");

  document.getElementById("statusCards").innerHTML = [
    ["立即補貨", summarySource.urgentCount, "需要優先補貨的品項"],
    ["庫存偏低", summarySource.lowCount, "已低於安全庫存下限"],
    ["即將到期", summarySource.expiringCount, "30 天內到期的醫藥用品"],
    ["已過期", summarySource.expiredCount, "已過期需優先處理的醫藥用品"],
  ].map(([title, value, desc]) => `<button class="status-card" data-kind="status" data-value="${escapeHtml(title)}"><strong>${value}</strong><h4>${escapeHtml(title)}</h4><p>${escapeHtml(desc)}</p></button>`).join("");

  const cleaningRows = inventoryRows.filter((row) => row.category === "清潔用品").map((row) => {
    const rule = cleaningRules[row.name];
    return {
      id: row.id,
      name: row.name,
      monthly: rule ? `${rule.perClass * state.settings.classCount} ${rule.unit}` : "-",
      stock: `${row.currentStock} ${row.unit}`,
      safety: `${row.safetyLow} ~ ${row.safetyHigh} ${row.unit}`,
      source: row.source || "",
    };
  });
  renderTable("cleaningReminder", [
    { label: "品項名稱", key: "name" },
    { label: "本月底預估發放", key: "monthly" },
    { label: "目前庫存", key: "stock" },
    { label: "安全庫存", key: "safety" },
    { label: "採購來源", key: "source" },
  ], cleaningRows);

  document.getElementById("overviewHighlights").innerHTML = [
    `目前共 ${summary.totalItems} 個品項，首頁只呈現摘要與提醒。`,
    `立即補貨 ${summary.urgent.length} 項，建議先點進去看建議補貨量與採購來源。`,
    `清潔用品與總務用品已納入比價架構，其餘分類後續可彈性加入。`,
    `醫藥用品已獨立管理批次與效期，保留先到期先使用的擴充方向。`,
  ].map((text) => `<div class="summary-item">${escapeHtml(text)}</div>`).join("");
}

function listRowsForMode(inventoryRows, medicineRows) {
  const mode = state.ui.listMode || { type: "category", value: "幼生用品" };
  if (mode.type === "category") {
    return {
      title: `${mode.value} 清單`,
      hint: `點選任一品項即可進入細節頁。這一層只顯示 ${mode.value} 相關品項。`,
      rows: inventoryRows.filter((row) => row.category === mode.value),
      columns: [
        { label: "品項名稱", render: (row) => `<button class="table-link" data-open-item="${row.id}">${escapeHtml(row.name)}</button>` },
        { label: "子分類", key: "subcategory" },
        { label: "規格", key: "spec" },
        { label: "尺寸", key: "size" },
        { label: "目前庫存", render: (row) => `${row.currentStock} ${row.unit}` },
        { label: "庫存狀態", render: (row) => statusChip(row.status) },
        { label: "建議補貨量", render: (row) => `${row.recommendedQty} ${row.unit}` },
      ],
    };
  }

  if (mode.value === "即將到期" || mode.value === "已過期") {
    return {
      title: `${mode.value} 清單`,
      hint: `僅顯示醫藥用品批次資料。點選品名可進入該藥品細節頁。`,
      rows: medicineRows.filter((row) => row.status === mode.value),
      columns: [
        { label: "品項名稱", render: (row) => `<button class="table-link" data-open-item="${row.itemId}">${escapeHtml(row.itemName)}</button>` },
        { label: "批號", key: "batchCode" },
        { label: "到期日", key: "expiryDate" },
        { label: "剩餘數量", render: (row) => `${row.remainingQty}` },
        { label: "效期狀態", render: (row) => statusChip(row.status) },
        { label: "存放位置", key: "location" },
      ],
    };
  }

  const mapStatus = mode.value === "立即補貨" ? "需立即補貨" : "庫存偏低";
  return {
    title: `${mode.value} 清單`,
    hint: `點選品項後可查看品項細節、最近異動與後續採購資訊。`,
    rows: inventoryRows.filter((row) => row.status === mapStatus),
    columns: [
      { label: "品項名稱", render: (row) => `<button class="table-link" data-open-item="${row.id}">${escapeHtml(row.name)}</button>` },
      { label: "分類", key: "category" },
      { label: "目前庫存", render: (row) => `${row.currentStock} ${row.unit}` },
      { label: "安全下限", render: (row) => `${row.safetyLow} ${row.unit}` },
      { label: "庫存狀態", render: (row) => statusChip(row.status) },
      { label: "建議補貨量", render: (row) => `${row.recommendedQty} ${row.unit}` },
    ],
  };
}

function renderListView(inventoryRows, medicineRows) {
  const search = document.getElementById("listSearch").value.trim();
  const config = listRowsForMode(inventoryRows, medicineRows);
  const rows = config.rows.filter((row) => !search || JSON.stringify(row).includes(search));
  document.getElementById("listTitle").textContent = config.title;
  document.getElementById("listHint").textContent = config.hint;
  renderTable("listTable", config.columns, rows, "目前沒有符合條件的資料");
}

function detailSection(title, body, action = "") {
  return `<section class="detail-card"><div class="section-head"><h4>${title}</h4>${action}</div>${body}</section>`;
}

function renderDetailView(inventoryRows) {
  const item = inventoryRows.find((row) => row.id === state.ui.selectedItemId) || inventoryRows[0];
  if (!item) {
    document.getElementById("detailBody").innerHTML = '<div class="empty-state">尚未選擇品項。</div>';
    return;
  }
  state.ui.selectedItemId = item.id;
  document.getElementById("detailTitle").textContent = `${item.name}｜品項細節`;

  const quotes = getItemQuotes(item.id);
  const batches = getItemBatches(item.id);
  const latestQuote = quotes[0];
  const cheapestPlatform = quotes[0]?.platform || "-";
  const orderBlock = `
    <div class="detail-metrics">
      <div><span>建議補貨量</span><strong>${item.recommendedQty} ${item.unit}</strong></div>
      <div><span>採購來源</span><strong>${item.source || "-"}</strong></div>
      <div><span>供應商 / 平台</span><strong>${latestQuote?.platform || item.supplier || "-"}</strong></div>
      <div><span>最近價格</span><strong>${latestQuote ? currency(latestQuote.totalCost) : item.lastPrice ? currency(item.lastPrice) : "-"}</strong></div>
      <div><span>最便宜網站</span><strong>${cheapestPlatform}</strong></div>
      <div><span>建議採購來源</span><strong>${cheapestPlatform}</strong></div>
    </div>
    <div class="order-actions">
      <button class="ghost-btn small-btn" data-copy-text="${escapeHtml(`${item.name}｜建議補貨 ${item.recommendedQty} ${item.unit}｜採購來源 ${item.source || "-"}`)}">複製下單摘要</button>
      <button class="ghost-btn small-btn" data-copy-text="${escapeHtml(`品名：${item.name}\n規格：${item.spec || "-"}\n尺寸：${item.size || "-"}\n目前庫存：${item.currentStock} ${item.unit}\n建議補貨量：${item.recommendedQty} ${item.unit}\n採購來源：${item.source || "-"}\n供應商：${latestQuote?.platform || "-"}\n參考價格：${latestQuote ? currency(latestQuote.totalCost) : "-"}`)}">複製下單資訊</button>
    </div>
  `;

  const baseInfo = `
    <div class="detail-grid">
      <div><span>品名</span><strong>${item.name}</strong></div>
      <div><span>類別</span><strong>${item.category}</strong></div>
      <div><span>子分類</span><strong>${item.subcategory || "-"}</strong></div>
      <div><span>規格</span><strong>${item.spec || "-"}</strong></div>
      <div><span>尺寸</span><strong>${item.size || "-"}</strong></div>
      <div><span>單位</span><strong>${item.unit}</strong></div>
      <div><span>目前庫存</span><strong>${item.currentStock} ${item.unit}</strong></div>
      <div><span>安全庫存下限</span><strong>${item.safetyLow} ${item.unit}</strong></div>
      <div><span>安全庫存上限</span><strong>${item.safetyHigh} ${item.unit}</strong></div>
      <div><span>庫存狀態</span><strong>${statusChip(item.status)}</strong></div>
      <div><span>建議補貨量</span><strong>${item.recommendedQty} ${item.unit}</strong></div>
      <div><span>存放位置</span><strong>${item.location || "-"}</strong></div>
      <div><span>採購來源</span><strong>${item.source || "-"}</strong></div>
      <div><span>備註</span><strong>${item.note || "-"}</strong></div>
    </div>
  `;

  const movementBody = item.recentMovements.length
    ? `<div class="mini-table">${item.recentMovements.map((movement) => `<div class="mini-row"><span>${movement.date}</span><span>${movement.type}</span><span>${movement.qty}</span><span>${movement.purpose || "-"}</span></div>`).join("")}</div>`
    : '<div class="empty-state">目前沒有最近進出入庫資料。</div>';

  const quoteBody = item.requiresQuote
    ? (quotes.length
      ? `<div class="mini-table">${quotes.slice(0, 3).map((quote, index) => `<div class="mini-row"><span>第 ${index + 1} 名｜${quote.platform}</span><span>${quote.productName || item.name}</span><span>${currency(quote.totalCost)}</span><span>${index === 0 ? "最便宜來源" : "參考來源"}</span></div>
         <div class="mini-row"><span>查價關鍵字：${quote.keyword || "-"}</span><span>商品連結：${quote.link ? `<a href="${quote.link}" target="_blank" rel="noreferrer">開啟連結</a>` : "-"}</span><span>更新時間：${quote.updatedAt}</span><span>${index === 0 ? "建議採購來源" : "參考平台"}</span></div>`).join("")}</div>
         <div class="compare-note">
           <p>自動比價升級架構：</p>
           <p>目前會顯示同品項最低價前三名。若已配置後端比價服務，可直接更新 ${AUTO_COMPARE_PLATFORMS.join(" / ")} 的即時價格。</p>
         </div>`
      : '<div class="empty-state">目前尚未輸入比價資料，可先用手動版，後續再升級成自動抓價。</div>')
    : '<div class="empty-state">此品項目前不納入比價管理。</div>';

  const medicineBody = item.category === "醫藥用品"
    ? (batches.length
      ? `<div class="mini-table">${batches.map((batch) => `<div class="mini-row"><span>${batch.batchCode}</span><span>${batch.expiryDate}</span><span>${batch.remainingQty}</span><span>${batch.status}</span></div>`).join("")}</div>
         <p class="muted">已保留依到期日排序，後續可直接擴充為先到期先使用。</p>`
      : '<div class="empty-state">目前沒有此藥品的批次資料。</div>')
    : '<div class="empty-state">此品項不是醫藥用品，不顯示批次效期資訊。</div>';

  document.getElementById("detailBody").innerHTML = [
    detailSection("品項基本資料", baseInfo),
    detailSection("後續下單參考", orderBlock),
    detailSection("最近進出入庫紀錄", movementBody),
    detailSection("比價資訊", quoteBody, item.requiresQuote ? '<div class="admin-actions"><span class="pill">清潔用品 / 總務用品</span><button class="ghost-btn small-btn" data-auto-compare="' + item.id + '">更新自動比價</button></div>' : ""),
    detailSection("醫藥用品批次 / 效期", medicineBody),
  ].join("");
}

function buildGuide() {
  document.getElementById("guideContent").innerHTML = guideSections.map((section) => `
    <article class="guide-card">
      <h4>${escapeHtml(section.title)}</h4>
      <p>${escapeHtml(section.body)}</p>
    </article>
  `).join("");
}

function populateSelectors() {
  const categories = CATEGORY_ORDER.map((category) => `<option value="${category}">${category}</option>`).join("");
  document.getElementById("itemCategoryInput").innerHTML = categories;
  const itemOptions = state.catalog.map((item) => `<option value="${item.id}">${item.name}</option>`).join("");
  document.getElementById("movementItem").innerHTML = itemOptions;
  document.getElementById("batchItem").innerHTML = state.catalog.filter((item) => item.category === "醫藥用品").map((item) => `<option value="${item.id}">${item.name}</option>`).join("");
  document.getElementById("quoteItem").innerHTML = state.catalog.filter((item) => isComparableCategory(item.category) && item.requiresQuote).map((item) => `<option value="${item.id}">${item.name}</option>`).join("");
}

function resetEditingState(kind = "") {
  if (!kind || kind === "item") state.ui.editing.itemId = "";
  if (!kind || kind === "movement") state.ui.editing.movementId = "";
  if (!kind || kind === "quote") state.ui.editing.quoteId = "";
  if (!kind || kind === "batch") state.ui.editing.batchId = "";
}

function setFormMode(kind, editing) {
  const map = {
    item: ["itemFormTitle", "itemEditBadge", "addItemBtn", "新增品項", "編輯模式", "儲存品項"],
    movement: ["movementFormTitle", "movementEditBadge", "addMovementBtn", "進出入庫紀錄", "編輯模式", "儲存異動紀錄"],
    quote: ["quoteFormTitle", "quoteEditBadge", "addQuoteBtn", "比價管理", "編輯模式", "儲存比價紀錄"],
    batch: ["batchFormTitle", "batchEditBadge", "addBatchBtn", "醫藥用品效期", "編輯模式", "儲存醫藥批次"],
  };
  const [titleId, badgeId, buttonId, baseTitle, editText, saveText] = map[kind];
  document.getElementById(titleId).textContent = editing ? `${baseTitle}｜編輯中` : baseTitle;
  document.getElementById(badgeId).textContent = editing ? editText : "新增模式";
  document.getElementById(buttonId).textContent = editing ? saveText : saveText.replace("儲存", "新增");
}

function resetItemForm() {
  resetEditingState("item");
  ["itemNameInput", "itemSubcategoryInput", "itemDetailInput", "itemSpecInput", "itemSizeInput", "itemUnitInput", "itemLocationInput", "itemSourceInput", "itemNoteInput"].forEach((id) => {
    document.getElementById(id).value = "";
  });
  document.getElementById("itemCategoryInput").value = CATEGORY_ORDER[0];
  document.getElementById("itemSafetyLowInput").value = "";
  document.getElementById("itemSafetyHighInput").value = "";
  document.getElementById("itemOpeningStockInput").value = "";
  document.getElementById("itemRequiresQuoteInput").value = "否";
  setFormMode("item", false);
}

function resetMovementForm() {
  resetEditingState("movement");
  document.getElementById("movementDate").value = today();
  document.getElementById("movementQty").value = "";
  document.getElementById("movementPurpose").value = "";
  document.getElementById("movementVendor").value = "";
  document.getElementById("movementUnitPrice").value = "";
  document.getElementById("movementOperator").value = "";
  document.getElementById("movementNote").value = "";
  document.getElementById("movementType").value = "進貨";
  setFormMode("movement", false);
}

function resetQuoteForm() {
  resetEditingState("quote");
  document.getElementById("quoteDate").value = today();
  document.getElementById("quoteProductName").value = "";
  document.getElementById("quoteKeyword").value = "";
  document.getElementById("quoteLink").value = "";
  document.getElementById("quoteUnit").value = "";
  document.getElementById("quotePrice").value = "";
  document.getElementById("quoteMinQty").value = "";
  document.getElementById("quoteLeadTime").value = "";
  document.getElementById("quoteShipping").value = "";
  document.getElementById("quoteNote").value = "";
  document.getElementById("quotePlatform").value = "酷澎 Coupang";
  setFormMode("quote", false);
}

function resetBatchForm() {
  resetEditingState("batch");
  document.getElementById("batchCode").value = "";
  document.getElementById("batchReceived").value = today();
  document.getElementById("batchExpiry").value = addDays(180);
  document.getElementById("batchQty").value = "";
  document.getElementById("batchUsed").value = "0";
  document.getElementById("batchNote").value = "";
  setFormMode("batch", false);
}

function renderOpsTables(inventoryRows) {
  renderTable("itemAdminTable", [
    { label: "品項名稱", key: "name" },
    { label: "分類", render: (row) => `${escapeHtml(row.category)} / ${escapeHtml(row.subcategory || "-")}` },
    { label: "目前庫存", render: (row) => `${row.currentStock} ${row.unit}` },
    { label: "比價", render: (row) => row.requiresQuote ? "是" : "否" },
    { label: "操作", render: (row) => `<div class="admin-actions"><button class="text-btn" data-edit-kind="item" data-id="${row.id}">編輯</button><button class="text-btn danger" data-delete-kind="item" data-id="${row.id}">刪除</button></div>` },
  ], inventoryRows, "目前沒有品項資料");

  renderTable("movementAdminTable", [
    { label: "日期", key: "date" },
    { label: "品項", render: (row) => {
      const item = state.catalog.find((entry) => entry.id === row.itemId);
      return `${escapeHtml(item?.name || row.itemId)}`;
    } },
    { label: "異動", key: "type" },
    { label: "數量", key: "qty" },
    { label: "用途", key: "purpose" },
    { label: "操作", render: (row) => `<div class="admin-actions"><button class="text-btn" data-edit-kind="movement" data-id="${row.id}">編輯</button><button class="text-btn danger" data-delete-kind="movement" data-id="${row.id}">刪除</button></div>` },
  ], [...state.movements].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12), "目前沒有異動資料");

  renderTable("quoteAdminTable", [
    { label: "更新時間", key: "updatedAt" },
    { label: "品項", render: (row) => {
      const item = state.catalog.find((entry) => entry.id === row.itemId);
      return `${escapeHtml(item?.name || row.itemId)}<br><span class="muted">${escapeHtml(row.platform || "-")}</span>`;
    } },
    { label: "商品名稱", render: (row) => escapeHtml(row.productName || "-") },
    { label: "價格", render: (row) => currency(Number(row.price || 0) + Number(row.shipping || 0)) },
    { label: "操作", render: (row) => `<div class="admin-actions"><button class="text-btn" data-edit-kind="quote" data-id="${row.id}">編輯</button><button class="text-btn danger" data-delete-kind="quote" data-id="${row.id}">刪除</button></div>` },
  ], [...state.quotes].map(normalizeQuote).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")).slice(0, 12), "目前沒有比價資料");

  renderTable("batchAdminTable", [
    { label: "批次編號", key: "batchCode" },
    { label: "品項", render: (row) => {
      const item = state.catalog.find((entry) => entry.id === row.itemId);
      return `${escapeHtml(item?.name || row.itemId)}`;
    } },
    { label: "到期日", key: "expiryDate" },
    { label: "剩餘量", render: (row) => `${Number(row.qty || 0) - Number(row.usedQty || 0)}` },
    { label: "操作", render: (row) => `<div class="admin-actions"><button class="text-btn" data-edit-kind="batch" data-id="${row.id}">編輯</button><button class="text-btn danger" data-delete-kind="batch" data-id="${row.id}">刪除</button></div>` },
  ], [...state.medicineBatches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)).slice(0, 12), "目前沒有醫藥批次資料");
}

function renderAll() {
  populateSelectors();
  const inventoryRows = computeInventoryRows();
  const medicineRows = computeMedicineRows();
  buildOverview(inventoryRows, medicineRows);
  renderListView(inventoryRows, medicineRows);
  renderDetailView(inventoryRows);
  renderOpsTables(inventoryRows);
  buildGuide();
  updateStorageStatus();
  saveState();
}

function requireValue(value, message) {
  if (value === "" || value === null || value === undefined || Number.isNaN(value)) {
    alert(message);
    throw new Error(message);
  }
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => alert("已複製到剪貼簿。")).catch(() => alert("複製失敗，請手動複製。"));
}

function handleOverviewClicks(event) {
  const target = event.target.closest("[data-kind]");
  if (!target) return;
  const kind = target.dataset.kind;
  const value = target.dataset.value;
  if (kind === "category") {
    goToList("category", value);
  } else {
    goToList("status", value);
  }
}

function startEdit(kind, id) {
  if (kind === "item") {
    const item = state.catalog.find((entry) => entry.id === id);
    if (!item) return;
    state.ui.editing.itemId = id;
    document.getElementById("itemNameInput").value = item.name;
    document.getElementById("itemCategoryInput").value = item.category;
    document.getElementById("itemSubcategoryInput").value = item.subcategory || "";
    document.getElementById("itemDetailInput").value = item.detail || "";
    document.getElementById("itemSpecInput").value = item.spec || "";
    document.getElementById("itemSizeInput").value = item.size || "";
    document.getElementById("itemUnitInput").value = item.unit || "";
    document.getElementById("itemLocationInput").value = item.location || "";
    document.getElementById("itemSafetyLowInput").value = item.safetyLow ?? "";
    document.getElementById("itemSafetyHighInput").value = item.safetyHigh ?? "";
    document.getElementById("itemOpeningStockInput").value = item.openingStock ?? "";
    document.getElementById("itemRequiresQuoteInput").value = item.requiresQuote ? "是" : "否";
    document.getElementById("itemSourceInput").value = item.source || "";
    document.getElementById("itemNoteInput").value = item.note || "";
    setFormMode("item", true);
  }

  if (kind === "movement") {
    const movement = state.movements.find((entry) => entry.id === id);
    if (!movement) return;
    state.ui.editing.movementId = id;
    document.getElementById("movementDate").value = movement.date || today();
    document.getElementById("movementItem").value = movement.itemId || "";
    document.getElementById("movementType").value = movement.type === "入庫" ? "進貨" : movement.type;
    document.getElementById("movementQty").value = movement.qty ?? "";
    document.getElementById("movementPurpose").value = movement.purpose || "";
    document.getElementById("movementVendor").value = movement.vendor || "";
    document.getElementById("movementUnitPrice").value = movement.unitPrice ?? "";
    document.getElementById("movementOperator").value = movement.operator || "";
    document.getElementById("movementNote").value = movement.note || "";
    setFormMode("movement", true);
  }

  if (kind === "quote") {
    const quote = state.quotes.find((entry) => entry.id === id);
    if (!quote) return;
    const normalized = normalizeQuote(quote);
    state.ui.editing.quoteId = id;
    document.getElementById("quoteDate").value = normalized.updatedAt || today();
    document.getElementById("quoteItem").value = normalized.itemId || "";
    document.getElementById("quotePlatform").value = normalized.platform || "酷澎 Coupang";
    document.getElementById("quoteProductName").value = normalized.productName || "";
    document.getElementById("quoteKeyword").value = normalized.keyword || "";
    document.getElementById("quoteLink").value = normalized.link || "";
    document.getElementById("quoteUnit").value = normalized.unit || "";
    document.getElementById("quotePrice").value = normalized.price ?? "";
    document.getElementById("quoteMinQty").value = normalized.minQty ?? "";
    document.getElementById("quoteLeadTime").value = normalized.leadTime ?? "";
    document.getElementById("quoteShipping").value = normalized.shipping ?? "";
    document.getElementById("quoteNote").value = normalized.note || "";
    setFormMode("quote", true);
  }

  if (kind === "batch") {
    const batch = state.medicineBatches.find((entry) => entry.id === id);
    if (!batch) return;
    state.ui.editing.batchId = id;
    document.getElementById("batchCode").value = batch.batchCode || "";
    document.getElementById("batchItem").value = batch.itemId || "";
    document.getElementById("batchReceived").value = batch.receivedDate || today();
    document.getElementById("batchExpiry").value = batch.expiryDate || addDays(180);
    document.getElementById("batchQty").value = batch.qty ?? "";
    document.getElementById("batchUsed").value = batch.usedQty ?? 0;
    document.getElementById("batchNote").value = batch.note || "";
    setFormMode("batch", true);
  }

  setActiveView("ops");
}

async function deleteRecord(kind, id) {
  if (kind === "item") {
    const item = state.catalog.find((entry) => entry.id === id);
    if (!item) return;
    if (!window.confirm(`確定刪除 ${item.name} 嗎？相關異動、比價與醫藥批次也會一起刪除。`)) return;
    if (APP_STORAGE_MODE === "cloud") {
      await apiRequest(`/items/${item.dbId}`, { method: "DELETE" });
      await loadCloudState();
    } else {
      state.catalog = state.catalog.filter((entry) => entry.id !== id);
      state.movements = state.movements.filter((entry) => entry.itemId !== id);
      state.quotes = state.quotes.filter((entry) => entry.itemId !== id);
      state.medicineBatches = state.medicineBatches.filter((entry) => entry.itemId !== id);
      if (state.ui.selectedItemId === id) state.ui.selectedItemId = state.catalog[0]?.id || "";
    }
    resetItemForm();
  }

  if (kind === "movement") {
    if (!window.confirm("確定刪除此筆異動紀錄嗎？")) return;
    if (APP_STORAGE_MODE === "cloud") {
      const target = state.movements.find((entry) => entry.id === id);
      if (target?.dbId) {
        await apiRequest(`/movements/${target.dbId}`, { method: "DELETE" });
        await loadCloudState();
      }
    } else {
      state.movements = state.movements.filter((entry) => entry.id !== id);
    }
    if (state.ui.editing.movementId === id) resetMovementForm();
  }

  if (kind === "quote") {
    if (!window.confirm("確定刪除此筆比價紀錄嗎？")) return;
    if (APP_STORAGE_MODE === "cloud") {
      const target = state.quotes.find((entry) => entry.id === id);
      if (target?.dbId) {
        await apiRequest(`/quotes/${target.dbId}`, { method: "DELETE" });
        await loadCloudState();
      }
    } else {
      state.quotes = state.quotes.filter((entry) => entry.id !== id);
    }
    if (state.ui.editing.quoteId === id) resetQuoteForm();
  }

  if (kind === "batch") {
    if (!window.confirm("確定刪除此筆醫藥批次嗎？")) return;
    if (APP_STORAGE_MODE === "cloud") {
      const target = state.medicineBatches.find((entry) => entry.id === id);
      if (target?.dbId) {
        await apiRequest(`/medicine-batches/${target.dbId}`, { method: "DELETE" });
        await loadCloudState();
      }
    } else {
      state.medicineBatches = state.medicineBatches.filter((entry) => entry.id !== id);
    }
    if (state.ui.editing.batchId === id) resetBatchForm();
  }

  renderAll();
}

function bindEvents() {
  document.querySelectorAll(".nav-link").forEach((button) => {
    button.addEventListener("click", () => setActiveView(button.dataset.viewTarget));
  });
  document.getElementById("goHomeBtn").addEventListener("click", () => setActiveView("overview"));
  document.getElementById("syncGoogleSheetBtn").addEventListener("click", () => {
    syncGoogleSheetFromUi();
  });
  document.getElementById("openGoogleSheetBtn").addEventListener("click", () => {
    const url = googleSheetSnapshot?.sheet_url || GOOGLE_SHEET_PUBLIC_URL;
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  });
  document.getElementById("listBackHomeBtn").addEventListener("click", () => setActiveView("overview"));
  document.getElementById("detailBackBtn").addEventListener("click", () => setActiveView("list"));
  document.getElementById("copyOrderBtn").addEventListener("click", () => {
    const item = computeInventoryRows().find((row) => row.id === state.ui.selectedItemId);
    if (!item) return;
    copyText(`${item.name}\n目前庫存：${item.currentStock} ${item.unit}\n建議補貨量：${item.recommendedQty} ${item.unit}\n採購來源：${item.source || "-"}`);
  });

  document.getElementById("kpiGrid").addEventListener("click", handleOverviewClicks);
  document.getElementById("categoryCards").addEventListener("click", handleOverviewClicks);
  document.getElementById("statusCards").addEventListener("click", handleOverviewClicks);

  document.getElementById("listSearch").addEventListener("input", () => renderListView(computeInventoryRows(), computeMedicineRows()));
  document.getElementById("listTable").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-open-item]");
    if (btn) openItemDetail(btn.dataset.openItem);
  });
  document.getElementById("detailBody").addEventListener("click", (event) => {
    const copyBtn = event.target.closest("[data-copy-text]");
    if (copyBtn) copyText(copyBtn.dataset.copyText);
    const autoCompareBtn = event.target.closest("[data-auto-compare]");
    if (autoCompareBtn) {
      refreshAutoCompare(autoCompareBtn.dataset.autoCompare).catch(() => {
        alert("自動比價更新失敗，請確認後端比價服務是否可用。");
      });
    }
  });
  document.getElementById("resetItemFormBtn").addEventListener("click", resetItemForm);
  document.getElementById("resetMovementFormBtn").addEventListener("click", resetMovementForm);
  document.getElementById("resetQuoteFormBtn").addEventListener("click", resetQuoteForm);
  document.getElementById("resetBatchFormBtn").addEventListener("click", resetBatchForm);
  document.getElementById("view-ops").addEventListener("click", (event) => {
    const editBtn = event.target.closest("[data-edit-kind]");
    if (editBtn) {
      startEdit(editBtn.dataset.editKind, editBtn.dataset.id);
      return;
    }
    const deleteBtn = event.target.closest("[data-delete-kind]");
    if (deleteBtn) {
      deleteRecord(deleteBtn.dataset.deleteKind, deleteBtn.dataset.id).catch(() => {
        alert("刪除失敗，請稍後再試。");
      });
    }
  });

  document.getElementById("addItemBtn").addEventListener("click", async () => {
    try {
      const editingId = state.ui.editing.itemId;
      const name = document.getElementById("itemNameInput").value.trim();
      requireValue(name, "請輸入品項名稱");
      const category = document.getElementById("itemCategoryInput").value;
      const id = editingId
        ? state.catalog.find((entry) => entry.id === editingId)?.id || generateNextItemId(category)
        : generateNextItemId(category);
      const newItem = {
        id,
        name,
        category,
        subcategory: document.getElementById("itemSubcategoryInput").value.trim(),
        detail: document.getElementById("itemDetailInput").value.trim(),
        spec: document.getElementById("itemSpecInput").value.trim(),
        size: document.getElementById("itemSizeInput").value.trim(),
        unit: document.getElementById("itemUnitInput").value.trim() || "件",
        location: document.getElementById("itemLocationInput").value.trim(),
        safetyLow: Number(document.getElementById("itemSafetyLowInput").value || 0),
        safetyHigh: Number(document.getElementById("itemSafetyHighInput").value || 0),
        openingStock: Number(document.getElementById("itemOpeningStockInput").value || 0),
        requiresQuote: isComparableCategory(category)
          ? document.getElementById("itemRequiresQuoteInput").value === "是"
          : false,
        source: document.getElementById("itemSourceInput").value.trim(),
        supplier: document.getElementById("itemSourceInput").value.trim(),
        lastPrice: 0,
        purchaseLink: "",
        note: document.getElementById("itemNoteInput").value.trim(),
      };
      if (isDuplicateItem(newItem, editingId)) {
        alert("相同品項或品項編號已存在，已略過避免重複存取。");
        return;
      }
      if (APP_STORAGE_MODE === "cloud") {
        const payload = {
          item_code: newItem.id,
          name: newItem.name,
          category: newItem.category,
          subcategory: newItem.subcategory,
          detail: newItem.detail,
          spec: newItem.spec,
          size: newItem.size,
          unit: newItem.unit,
          location: newItem.location,
          safety_low: newItem.safetyLow,
          safety_high: newItem.safetyHigh,
          opening_stock: newItem.openingStock,
          requires_quote: newItem.requiresQuote,
          source: newItem.source,
          supplier: newItem.supplier,
          last_price: newItem.lastPrice,
          purchase_link: newItem.purchaseLink,
          note: newItem.note,
        };
        if (editingId) {
          const target = state.catalog.find((entry) => entry.id === editingId);
          await apiRequest(`/items/${target.dbId}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          await apiRequest("/items", { method: "POST", body: JSON.stringify(payload) });
        }
        await loadCloudState();
      } else {
        if (editingId) {
          const index = state.catalog.findIndex((entry) => entry.id === editingId);
          if (index >= 0) {
            state.catalog[index] = { ...state.catalog[index], ...newItem };
            if (editingId !== id) {
              state.movements = state.movements.map((entry) => entry.itemId === editingId ? { ...entry, itemId: id } : entry);
              state.quotes = state.quotes.map((entry) => entry.itemId === editingId ? { ...entry, itemId: id } : entry);
              state.medicineBatches = state.medicineBatches.map((entry) => entry.itemId === editingId ? { ...entry, itemId: id } : entry);
            }
          }
        } else {
          state.catalog.push(newItem);
        }
      }
      state.ui.selectedItemId = newItem.id;
      const targetCategory = newItem.category;
      resetItemForm();
      renderAll();
      goToList("category", targetCategory);
    } catch {}
  });

  document.getElementById("addMovementBtn").addEventListener("click", async () => {
    try {
      const editingId = state.ui.editing.movementId;
      const movementTypeMap = { "進貨": "入庫", "出庫": "出庫", "發放": "發放", "報廢": "報廢", "調整": "調整", "入庫": "入庫" };
      const date = document.getElementById("movementDate").value;
      const itemId = document.getElementById("movementItem").value;
      const type = movementTypeMap[document.getElementById("movementType").value] || document.getElementById("movementType").value;
      const qty = Number(document.getElementById("movementQty").value);
      requireValue(date, "請選擇日期");
      requireValue(itemId, "請選擇品項");
      requireValue(qty, "請輸入數量");
      const newMovement = {
        id: editingId || uid("TXN"),
        date,
        itemId,
        type,
        qty,
        purpose: document.getElementById("movementPurpose").value.trim(),
        vendor: document.getElementById("movementVendor").value.trim(),
        unitPrice: Number(document.getElementById("movementUnitPrice").value || 0),
        operator: document.getElementById("movementOperator").value.trim(),
        note: document.getElementById("movementNote").value.trim(),
      };
      if (isDuplicateMovement(newMovement, editingId)) {
        alert("相同日期、品項、異動類型、數量與用途的紀錄已存在，已略過避免重複存取。");
        return;
      }
      if (APP_STORAGE_MODE === "cloud") {
        const payload = {
          item_id: getCatalogDbIdByCode(itemId),
          movement_date: date,
          movement_type: type,
          qty,
          purpose: newMovement.purpose,
          vendor: newMovement.vendor,
          unit_price: newMovement.unitPrice,
          operator_name: newMovement.operator,
          note: newMovement.note,
        };
        if (editingId) {
          const target = state.movements.find((entry) => entry.id === editingId);
          await apiRequest(`/movements/${target.dbId}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          await apiRequest("/movements", { method: "POST", body: JSON.stringify(payload) });
        }
        await loadCloudState();
      } else {
        if (editingId) {
          const index = state.movements.findIndex((entry) => entry.id === editingId);
          if (index >= 0) state.movements[index] = newMovement;
        } else {
          state.movements.unshift(newMovement);
        }
      }
      resetMovementForm();
      renderAll();
      openItemDetail(itemId);
    } catch {}
  });

  document.getElementById("addQuoteBtn").addEventListener("click", async () => {
    try {
      const editingId = state.ui.editing.quoteId;
      const itemId = document.getElementById("quoteItem").value;
      const item = state.catalog.find((entry) => entry.id === itemId);
      const platform = document.getElementById("quotePlatform").value.trim();
      const productName = document.getElementById("quoteProductName").value.trim();
      const keyword = document.getElementById("quoteKeyword").value.trim();
      const link = document.getElementById("quoteLink").value.trim();
      const updatedAt = document.getElementById("quoteDate").value;
      requireValue(document.getElementById("quoteDate").value, "請選擇日期");
      requireValue(itemId, "請選擇品項");
      requireValue(platform, "請選擇平台名稱");
      if (!item || !isComparableCategory(item.category)) {
        alert("只有清潔用品與總務用品可以新增比價資料。");
        return;
      }
      const newQuote = {
        id: editingId || uid("Q"),
        updatedAt,
        itemId,
        keyword,
        platform,
        productName,
        link,
        unit: document.getElementById("quoteUnit").value.trim(),
        price: Number(document.getElementById("quotePrice").value || 0),
        minQty: Number(document.getElementById("quoteMinQty").value || 0),
        leadTime: Number(document.getElementById("quoteLeadTime").value || 0),
        shipping: Number(document.getElementById("quoteShipping").value || 0),
        note: document.getElementById("quoteNote").value.trim(),
      };
      if (isDuplicateQuote(newQuote, editingId)) {
        alert("相同平台、相同商品、相同價格與更新時間的比價資料已存在，已略過避免重複存取。");
        return;
      }
      if (APP_STORAGE_MODE === "cloud") {
        const payload = {
          item_id: getCatalogDbIdByCode(itemId),
          updated_at: updatedAt,
          keyword,
          platform,
          product_name: productName,
          link,
          unit: newQuote.unit,
          price: newQuote.price,
          shipping: newQuote.shipping,
          min_qty: newQuote.minQty,
          lead_time: newQuote.leadTime,
          note: newQuote.note,
          source_type: newQuote.sourceType || "manual",
        };
        if (editingId) {
          const target = state.quotes.find((entry) => entry.id === editingId);
          await apiRequest(`/quotes/${target.dbId}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          await apiRequest("/quotes", { method: "POST", body: JSON.stringify(payload) });
        }
        await loadCloudState();
      } else {
        if (editingId) {
          const index = state.quotes.findIndex((entry) => entry.id === editingId);
          if (index >= 0) state.quotes[index] = newQuote;
        } else {
          state.quotes.unshift(newQuote);
        }
      }
      resetQuoteForm();
      renderAll();
      openItemDetail(itemId);
    } catch {}
  });

  document.getElementById("addBatchBtn").addEventListener("click", async () => {
    try {
      const editingId = state.ui.editing.batchId;
      const batchCode = document.getElementById("batchCode").value.trim();
      const itemId = document.getElementById("batchItem").value;
      requireValue(batchCode, "請輸入批次編號");
      requireValue(itemId, "請選擇醫藥品項");
      requireValue(document.getElementById("batchReceived").value, "請選擇進貨日期");
      requireValue(document.getElementById("batchExpiry").value, "請選擇到期日");
      requireValue(Number(document.getElementById("batchQty").value), "請輸入批次數量");
      const newBatch = {
        id: editingId || uid("BATCH"),
        batchCode,
        itemId,
        manufactureDate: "",
        receivedDate: document.getElementById("batchReceived").value,
        expiryDate: document.getElementById("batchExpiry").value,
        qty: Number(document.getElementById("batchQty").value),
        usedQty: Number(document.getElementById("batchUsed").value || 0),
        note: document.getElementById("batchNote").value.trim(),
      };
      if (isDuplicateBatch(newBatch, editingId)) {
        alert("相同品項、相同批號與相同到期日的批次已存在，已略過避免重複存取。");
        return;
      }
      if (APP_STORAGE_MODE === "cloud") {
        const payload = {
          item_id: getCatalogDbIdByCode(itemId),
          batch_code: batchCode,
          manufacture_date: null,
          received_date: newBatch.receivedDate,
          expiry_date: newBatch.expiryDate,
          qty: newBatch.qty,
          used_qty: newBatch.usedQty,
          note: newBatch.note,
        };
        if (editingId) {
          const target = state.medicineBatches.find((entry) => entry.id === editingId);
          await apiRequest(`/medicine-batches/${target.dbId}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          await apiRequest("/medicine-batches", { method: "POST", body: JSON.stringify(payload) });
        }
        await loadCloudState();
      } else {
        if (editingId) {
          const index = state.medicineBatches.findIndex((entry) => entry.id === editingId);
          if (index >= 0) state.medicineBatches[index] = newBatch;
        } else {
          state.medicineBatches.unshift(newBatch);
        }
      }
      resetBatchForm();
      renderAll();
      openItemDetail(itemId);
    } catch {}
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    if (APP_STORAGE_MODE === "cloud") {
      alert("雲端模式請改由後端或資料庫備份，不使用本機 JSON 匯出。");
      return;
    }
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `kindergarten_inventory_backup_${today()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("importInput").addEventListener("change", async (event) => {
    if (APP_STORAGE_MODE === "cloud") {
      alert("雲端模式暫不支援直接由前端匯入 JSON，建議改做後端匯入工具。");
      event.target.value = "";
      return;
    }
    const file = event.target.files[0];
    if (!file) return;
    try {
      state = sanitizeState(JSON.parse(await file.text()));
      renderAll();
    } catch {
      alert("匯入失敗，請確認 JSON 格式是否正確。");
    }
    event.target.value = "";
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (APP_STORAGE_MODE === "cloud") {
      alert("雲端模式暫不提供前端重設範例資料。");
      return;
    }
    if (!window.confirm("確定要重設成範例資料嗎？目前資料會被覆蓋。")) return;
    state = sanitizeState(createSeedState());
    renderAll();
    setActiveView("overview");
  });
}

function setDefaultDates() {
  resetItemForm();
  resetMovementForm();
  resetQuoteForm();
  resetBatchForm();
}

async function initializeApp() {
  setDefaultDates();
  bindEvents();
  if (APP_STORAGE_MODE === "cloud") {
    try {
      document.getElementById("storageStatus").textContent = "雲端載入中";
      document.getElementById("storageStatusHint").textContent = "正在連接後端與 Google 試算表資料。";
      await loadGoogleSheetStatus();
      await loadCloudState();
    } catch (error) {
      console.error(error);
      document.getElementById("storageStatus").textContent = "雲端連線失敗";
      document.getElementById("storageStatusHint").textContent = "目前無法讀取雲端後端或 Google 試算表同步狀態。";
      alert("雲端資料載入失敗，請確認後端 API 是否已啟動。");
    }
  }
  renderAll();
  setActiveView(state.ui?.currentView || "overview");
}

initializeApp();
