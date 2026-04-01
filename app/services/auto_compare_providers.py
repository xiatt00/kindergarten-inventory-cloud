import json
import re
import urllib.parse
import urllib.request


USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0 Safari/537.36"
)


def fetch_text(url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept-Language": "zh-TW,zh;q=0.9"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def fetch_json(url, timeout=12):
    return json.loads(fetch_text(url, timeout=timeout))


def clean_price(value):
    if value is None:
        return 0
    if isinstance(value, (int, float)):
        return int(value)
    digits = re.sub(r"[^\d]", "", str(value))
    return int(digits) if digits else 0


def normalize_result(platform, keyword, name, link, price, shipping=0, unit="", note="自動比價"):
    total = clean_price(price) + clean_price(shipping)
    if not name or total <= 0:
        return None
    return {
        "platform": platform,
        "keyword": keyword,
        "productName": name.strip(),
        "link": link.strip(),
        "unit": unit.strip(),
        "price": clean_price(price),
        "shipping": clean_price(shipping),
        "updatedAt": "",
        "note": note,
        "totalCost": total,
    }


def search_pchome(keyword):
    url = (
        "https://ecshweb.pchome.com.tw/search/v3.3/all/results?"
        + urllib.parse.urlencode({"q": keyword, "page": 1, "sort": "sale/dc"})
    )
    payload = fetch_json(url)
    results = []
    for prod in payload.get("prods", [])[:8]:
        link = f"https://24h.pchome.com.tw/prod/{prod.get('Id', '')}"
        item = normalize_result(
            "PChome",
            keyword,
            prod.get("name", ""),
            link,
            prod.get("price"),
            0,
            prod.get("unit", "") or "",
        )
        if item:
            results.append(item)
    return results


def search_momo(keyword):
    url = (
        "https://www.momoshop.com.tw/search/searchShop.jsp?"
        + urllib.parse.urlencode({"keyword": keyword})
    )
    html = fetch_text(url)
    results = []

    patterns = [
        re.compile(
            r'"goodsName":"(?P<name>.*?)".{0,250}?"goodsPrice":"?(?P<price>\d+)"?.{0,400}?"goodsUrl":"(?P<link>.*?)"',
            re.S,
        ),
        re.compile(
            r'"name":"(?P<name>.*?)".{0,250}?"price":"?(?P<price>\d+)"?.{0,400}?"url":"(?P<link>.*?)"',
            re.S,
        ),
    ]
    for pattern in patterns:
        for match in pattern.finditer(html):
            link = match.group("link").replace("\\/", "/")
            if link and link.startswith("/"):
                link = f"https://www.momoshop.com.tw{link}"
            item = normalize_result("momo", keyword, _unescape(match.group("name")), link, match.group("price"))
            if item:
                results.append(item)
            if len(results) >= 6:
                return results
    return results


def search_coupang(keyword):
    url = "https://www.coupang.com/np/search?" + urllib.parse.urlencode({"q": keyword})
    html = fetch_text(url)
    results = []
    pattern = re.compile(
        r'<a[^>]+class="search-product-link"[^>]+href="(?P<link>[^"]+)".*?'
        r'<div[^>]+class="name"[^>]*>(?P<name>.*?)</div>.*?'
        r'<strong[^>]+class="price-value"[^>]*>(?P<price>[\d,]+)</strong>',
        re.S,
    )
    for match in pattern.finditer(html):
        link = match.group("link")
        if link.startswith("/"):
            link = f"https://www.coupang.com{link}"
        item = normalize_result(
            "酷澎 Coupang",
            keyword,
            _strip_tags(match.group("name")),
            link,
            match.group("price"),
        )
        if item:
            results.append(item)
        if len(results) >= 6:
            break
    return results


def search_shopee(keyword):
    html = fetch_text("https://shopee.tw/search?" + urllib.parse.urlencode({"keyword": keyword}))
    results = []

    pattern = re.compile(
        r'"name":"(?P<name>.*?)".{0,500}?"price":(?P<price>\d+).{0,300}?"itemid":(?P<itemid>\d+).{0,200}?"shopid":(?P<shopid>\d+)',
        re.S,
    )
    for match in pattern.finditer(html):
        raw_price = int(match.group("price"))
        price = int(raw_price / 100000) if raw_price > 100000 else raw_price
        link = f"https://shopee.tw/product/{match.group('shopid')}/{match.group('itemid')}"
        item = normalize_result("蝦皮", keyword, _unescape(match.group("name")), link, price)
        if item:
            results.append(item)
        if len(results) >= 6:
            break
    return results


def _strip_tags(value):
    return re.sub(r"<[^>]+>", "", value or "").replace("&nbsp;", " ").strip()


def _unescape(value):
    return (
        str(value or "")
        .replace('\\"', '"')
        .replace("\\/", "/")
        .replace("&quot;", '"')
        .replace("&#39;", "'")
    )


def search_all(keyword):
    providers = [
        ("PChome", search_pchome),
        ("momo", search_momo),
        ("酷澎 Coupang", search_coupang),
        ("蝦皮", search_shopee),
    ]
    all_results = []
    provider_status = []
    for name, fn in providers:
        try:
            found = fn(keyword)
            provider_status.append({"platform": name, "ok": True, "count": len(found)})
            all_results.extend(found)
        except Exception as exc:
            provider_status.append({"platform": name, "ok": False, "error": str(exc)})

    dedup = []
    seen = set()
    for entry in sorted(all_results, key=lambda item: (item["totalCost"], item["platform"], item["productName"])):
        key = (entry["platform"], entry["productName"], entry["link"], entry["totalCost"])
        if key in seen:
            continue
        seen.add(key)
        dedup.append(entry)

    for entry in dedup:
        entry["updatedAt"] = entry.get("updatedAt") or _today()

    return {"results": dedup[:3], "providers": provider_status}


def _today():
    from datetime import date
    return date.today().isoformat()
