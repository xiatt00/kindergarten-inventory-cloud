window.APP_STORAGE_MODE = "cloud";
window.APP_HOSTNAME = window.location.hostname || "127.0.0.1";
window.APP_PROTOCOL = window.location.protocol === "https:" ? "https:" : "http:";
window.APP_PORT = window.location.port || "";
window.APP_IS_LOCAL_FRONTEND = window.APP_PORT === "8000";
window.APP_ORIGIN = `${window.APP_PROTOCOL}//${window.APP_HOSTNAME}${window.APP_PORT ? `:${window.APP_PORT}` : ""}`;
window.APP_API_BASE_URL = window.APP_IS_LOCAL_FRONTEND
  ? `${window.APP_PROTOCOL}//${window.APP_HOSTNAME}:8780/api`
  : `${window.APP_ORIGIN}/api`;
window.AUTO_COMPARE_ENDPOINT = window.APP_IS_LOCAL_FRONTEND
  ? `${window.APP_PROTOCOL}//${window.APP_HOSTNAME}:8765/api/compare`
  : `${window.APP_ORIGIN}/api/compare`;
window.GOOGLE_SHEET_PUBLIC_URL = "https://docs.google.com/spreadsheets/d/17bM4E1clcJzy8550f2pzK5dyotMAONQlZwKw8kQIbJA/edit";
