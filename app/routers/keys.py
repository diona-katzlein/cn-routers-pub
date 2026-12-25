import json
import secrets
from datetime import datetime
from typing import Any, Dict, List
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from app.core.config import DATA_DIR, KEYS_FILE

router = APIRouter(prefix="/api/keys", tags=["keys"])
INVITES_FILE = DATA_DIR / "invites.json"


def load_keys() -> List[Dict[str, Any]]:
    if not KEYS_FILE.exists():
        return []
    try:
        return json.loads(KEYS_FILE.read_text(encoding="utf-8"))
    except Exception:
        return []


def save_keys(items: List[Dict[str, Any]]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    KEYS_FILE.write_text(json.dumps(items, indent=2), encoding="utf-8")


def load_invites() -> List[Dict[str, Any]]:
    if not INVITES_FILE.exists():
        return []
    try:
        return json.loads(INVITES_FILE.read_text(encoding="utf-8"))
    except Exception:
        return []


def save_invites(items: List[Dict[str, Any]]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    INVITES_FILE.write_text(json.dumps(items, indent=2), encoding="utf-8")


@router.get("")
async def list_keys():
    return {"keys": load_keys(), "invites": load_invites()}


@router.post("")
async def create_key(payload: Dict[str, Any]):
    nama = str(payload.get("nama") or "CN Key").strip()
    raw_prefix = str(payload.get("prefix") or "cn-sk-").strip()
    prefix = "".join(c for c in raw_prefix if c.isalnum() or c in ("-", "_")) or "cn-sk-"
    allow_uncensored = bool(payload.get("allow_uncensored", False))
    new_key = f"{prefix}{secrets.token_hex(16)}"
    items = load_keys()
    entry = {
        "nama": nama,
        "api_key": new_key,
        "enabled": True,
        "allow_uncensored": allow_uncensored,
        "uncensored_providers": payload.get("uncensored_providers") or ["all"],
        "max_ips": int(payload.get("max_ips") or 0),
        "rpm_limit": int(payload.get("rpm_limit") or 0),
        "limit_type": str(payload.get("limit_type") or "unlimited"),
        "limit_value": float(payload.get("limit_value") or 0),
        "reset_window": str(payload.get("reset_window") or "day"),
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    items.append(entry)
    save_keys(items)
    return {"ok": True, "key": entry}


@router.post("/update")
async def update_key(payload: Dict[str, Any]):
    target = str(payload.get("api_key") or "")
    items = load_keys()
    for k in items:
        if k.get("api_key") == target:
            if "nama" in payload:
                k["nama"] = str(payload["nama"] or "CN Key").strip()
            if "allow_uncensored" in payload:
                k["allow_uncensored"] = bool(payload["allow_uncensored"])
            if "uncensored_providers" in payload:
                k["uncensored_providers"] = payload["uncensored_providers"] or ["all"]
            k["max_ips"] = int(payload.get("max_ips") or 0)
            k["rpm_limit"] = int(payload.get("rpm_limit") or 0)
            k["limit_type"] = str(payload.get("limit_type") or "unlimited")
            k["limit_value"] = float(payload.get("limit_value") or 0)
            k["reset_window"] = str(payload.get("reset_window") or "day")
            save_keys(items)
            return {"ok": True, "key": k}
    return JSONResponse(status_code=404, content={"ok": False, "error": "Key tidak ditemukan"})


@router.post("/invites")
async def create_invite(payload: Dict[str, Any]):
    max_uses = max(1, int(payload.get("max_uses") or 5))
    raw_prefix = str(payload.get("prefix") or "cn-sk-").strip()
    prefix = "".join(c for c in raw_prefix if c.isalnum() or c in ("-", "_")) or "cn-sk-"
    code = secrets.token_urlsafe(8)
    invites = load_invites()
    entry = {
        "code": code,
        "max_uses": max_uses,
        "used_count": 0,
        "prefix": prefix,
        "allow_uncensored": bool(payload.get("allow_uncensored", False)),
        "uncensored_providers": payload.get("uncensored_providers") or ["all"],
        "max_ips": int(payload.get("max_ips") or 1),
        "rpm_limit": int(payload.get("rpm_limit") or 20),
        "limit_type": str(payload.get("limit_type") or "unlimited"),
        "limit_value": float(payload.get("limit_value") or 0),
        "reset_window": str(payload.get("reset_window") or "day"),
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    invites.append(entry)
    save_invites(invites)
    return {"ok": True, "invite": entry}


@router.post("/invites/delete")
async def delete_invite(payload: Dict[str, Any]):
    code = str(payload.get("code") or "").strip()
    invites = [i for i in load_invites() if i.get("code") != code]
    save_invites(invites)
    return {"ok": True}


@router.post("/invites/claim")
async def claim_invite(payload: Dict[str, Any]):
    code = str(payload.get("code") or "").strip()
    nama = str(payload.get("nama") or "").strip()
    if not nama:
        return JSONResponse(status_code=400, content={"ok": False, "error": "Nama wajib diisi."})
    invites = load_invites()
    for inv in invites:
        if inv.get("code") == code:
            if inv.get("used_count", 0) >= inv.get("max_uses", 1):
                return JSONResponse(status_code=410, content={"ok": False, "error": "Link invite sudah penuh / expired."})
            inv["used_count"] = int(inv.get("used_count", 0)) + 1
            save_invites(invites)
            new_key = f"{inv.get('prefix', 'cn-sk-')}{secrets.token_hex(16)}"
            keys = load_keys()
            keys.append({
                "nama": nama,
                "api_key": new_key,
                "enabled": True,
                "allow_uncensored": bool(inv.get("allow_uncensored", False)),
                "uncensored_providers": inv.get("uncensored_providers") or ["all"],
                "max_ips": int(inv.get("max_ips", 1)),
                "rpm_limit": int(inv.get("rpm_limit", 20)),
                "limit_type": str(inv.get("limit_type", "unlimited")),
                "limit_value": float(inv.get("limit_value", 0)),
                "reset_window": str(inv.get("reset_window", "day")),
                "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            })
            save_keys(keys)
            from app.routers.aliases import load_aliases
            allowed_models = [a for a in load_aliases().keys() if "abliterated" not in a.lower() and "uncensored" not in a.lower()]
            return {"ok": True, "api_key": new_key, "nama": nama, "models": allowed_models}
    return JSONResponse(status_code=404, content={"ok": False, "error": "Link invite tidak ditemukan."})


@router.post("/toggle-uncensored")
async def toggle_uncensored(payload: Dict[str, Any]):
    target = str(payload.get("api_key") or "")
    items = load_keys()
    for k in items:
        if k.get("api_key") == target:
            k["allow_uncensored"] = bool(payload.get("allow_uncensored", False))
            save_keys(items)
            return {"ok": True}
    return {"ok": False}


@router.post("/toggle")
async def toggle_key(payload: Dict[str, Any]):
    target = str(payload.get("api_key") or "")
    items = load_keys()
    for k in items:
        if k.get("api_key") == target:
            k["enabled"] = bool(payload.get("enabled", True))
            save_keys(items)
            return {"ok": True}
    return {"ok": False}


@router.post("/delete")
async def delete_key(payload: Dict[str, Any]):
    target = str(payload.get("api_key") or "")
    items = [k for k in load_keys() if k.get("api_key") != target]
    save_keys(items)
    return {"ok": True}


@router.post("/apply-bansos")
async def apply_bansos_to_keys():
    from app.routers.aliases import load_bansos
    bansos = load_bansos()
    items = load_keys()
    active = [k for k in items if k.get("enabled", True)]
    uncen = [k for k in active if k.get("allow_uncensored", False)]
    return {"ok": True, "bansos_count": len(bansos), "keys_total": len(active), "uncen_keys": len(uncen)}
    save_keys(items)
    return {"ok": True}
