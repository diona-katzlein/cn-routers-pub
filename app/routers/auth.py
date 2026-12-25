import hashlib
import os
import hmac
import json
import secrets
from typing import Any, Dict, Optional
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from app.core.config import DATA_DIR
from app.routers.keys import load_keys

router = APIRouter(prefix="/api/auth", tags=["auth"])
AUTH_FILE = DATA_DIR / "auth.json"
SESSION_COOKIE = "cn_router_session"
_SECRET = os.environ.get("CN_ROUTER_SECRET") or secrets.token_hex(32)


def _ensure_auth_file() -> Dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not AUTH_FILE.exists():
        default = {"username": "admin", "password_hash": hashlib.sha256(b"cnrouter123").hexdigest()}
        AUTH_FILE.write_text(json.dumps(default, indent=2), encoding="utf-8")
        return default
    return json.loads(AUTH_FILE.read_text(encoding="utf-8"))


def _sign(user: str) -> str:
    sig = hmac.new(_SECRET.encode(), user.encode(), hashlib.sha256).hexdigest()
    return f"{user}.{sig}"


def get_session_user(request: Request) -> Optional[str]:
    val = request.cookies.get(SESSION_COOKIE, "")
    if "." not in val:
        return None
    user, sig = val.rsplit(".", 1)
    expected = hmac.new(_SECRET.encode(), user.encode(), hashlib.sha256).hexdigest()
    return user if hmac.compare_digest(sig, expected) else None


@router.get("/me")
async def me(request: Request):
    u = get_session_user(request)
    if not u:
        return {"authenticated": False}
    if u.startswith("key:"):
        _, nama, ak = u.split(":", 2)
        return {"authenticated": True, "role": "key", "username": nama, "api_key": ak}
    return {"authenticated": True, "role": "admin", "username": u}


@router.post("/login-key")
async def login_key(payload: Dict[str, Any], request: Request):
    ak = str(payload.get("api_key") or "").strip()
    matched = next((k for k in load_keys() if k.get("api_key") == ak and k.get("enabled", True)), None)
    if not matched:
        return JSONResponse(status_code=401, content={"ok": False, "error": "API Key tidak valid atau nonaktif."})
    is_https = request.headers.get("x-forwarded-proto", "").lower() == "https" or request.url.scheme == "https"
    resp = JSONResponse({"ok": True, "role": "key", "username": matched.get("nama", "User")})
    resp.set_cookie(SESSION_COOKIE, _sign(f"key:{matched.get('nama', 'User')}:{ak}"), httponly=True, samesite="lax", secure=is_https, max_age=86400 * 7)
    return resp


@router.post("/change-password")
async def change_password(payload: Dict[str, Any], request: Request):
    u = get_session_user(request)
    if not u or u.startswith("key:"):
        return JSONResponse(status_code=401, content={"ok": False, "error": "Unauthorized"})
    new_pw = str(payload.get("new_password") or "").strip()
    if len(new_pw) < 4:
        return JSONResponse(status_code=400, content={"ok": False, "error": "Password minimal 4 karakter."})
    cfg = _ensure_auth_file()
    cfg["password_hash"] = hashlib.sha256(new_pw.encode()).hexdigest()
    AUTH_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    return {"ok": True}


@router.post("/login")
async def login(payload: Dict[str, Any], request: Request):
    cfg = _ensure_auth_file()
    user = str(payload.get("username") or "").strip()
    pw = str(payload.get("password") or "")
    pw_hash = hashlib.sha256(pw.encode()).hexdigest()
    if user == cfg.get("username") and pw_hash == cfg.get("password_hash"):
        is_https = request.headers.get("x-forwarded-proto", "").lower() == "https" or request.url.scheme == "https"
        resp = JSONResponse({"ok": True, "username": user})
        resp.set_cookie(SESSION_COOKIE, _sign(user), httponly=True, samesite="lax", secure=is_https, max_age=86400 * 7)
        return resp
    return JSONResponse(status_code=401, content={"ok": False, "error": "Username atau password salah."})


@router.post("/logout")
async def logout():
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(SESSION_COOKIE)
    return resp
