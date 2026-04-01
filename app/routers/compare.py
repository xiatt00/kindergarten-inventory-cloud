from fastapi import APIRouter, HTTPException, Query

from ..services.auto_compare_providers import search_all


router = APIRouter(prefix="/compare", tags=["compare"])


@router.get("")
def compare_items(keyword: str = Query(default=""), itemId: str = Query(default="")):
    if not keyword.strip():
        raise HTTPException(status_code=400, detail="keyword is required")
    result = search_all(keyword.strip())
    return {
        "ok": True,
        "itemId": itemId,
        "keyword": keyword.strip(),
        "results": result["results"],
        "providers": result["providers"],
    }
