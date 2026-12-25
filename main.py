import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import DEFAULT_PORT, STATIC_DIR
from app.routers import aliases, auth, chat, keys, providers, stats
from app.storage.db import init_db

app = FastAPI(title="CN-Router", version="1.0.0", docs_url=None, redoc_url=None, openapi_url=None)

_PUBLIC_PATHS = {
    "/",
    "/api/auth/me",
    "/api/auth/login",
    "/api/auth/login-key",
    "/api/auth/logout",
}


class AuthGuardMiddleware:
    """Server-side guard: /api/* admin-only, /v1/* valid key or admin session."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return
        path = scope.get("path", "")
        method = scope.get("method", "GET")

        async def send_with_headers(message):
            if message.get("type") == "http.response.start":
                headers = list(message.get("headers", []))
                headers.append((b"x-content-type-options", b"nosniff"))
                headers.append((b"x-frame-options", b"DENY"))
                headers.append((b"referrer-policy", b"no-referrer"))
                if path.startswith(("/api/", "/v1/")):
                    headers.append((b"cache-control", b"no-store"))
                message = {**message, "headers": headers}
            await send(message)

        if method == "OPTIONS" or path in _PUBLIC_PATHS or path.startswith("/static/") or (
            method == "POST" and path == "/api/keys/invites/claim"
        ):
            await self.app(scope, receive, send_with_headers)
            return

        request = Request(scope)
        session_user = auth.get_session_user(request)
        is_admin = bool(session_user and not session_user.startswith("key:"))
        bearer = ""
        auth_hdr = request.headers.get("authorization", "")
        if auth_hdr.startswith("Bearer "):
            bearer = auth_hdr[7:].strip()
        key_session_key = ""
        if session_user and session_user.startswith("key:"):
            parts = session_user.split(":", 2)
            if len(parts) == 3:
                key_session_key = parts[2]
        valid_keys = {
            str(k.get("api_key"))
            for k in keys.load_keys()
            if k.get("api_key") and k.get("enabled", True)
        }
        has_valid_key = bearer in valid_keys or key_session_key in valid_keys

        if path.startswith("/api/"):
            allowed = is_admin
        elif path.startswith("/v1/"):
            allowed = is_admin or has_valid_key
            if allowed and not bearer and key_session_key in valid_keys:
                headers = [(k, v) for k, v in scope.get("headers", []) if k.lower() != b"authorization"]
                headers.append((b"authorization", f"Bearer {key_session_key}".encode()))
                scope = {**scope, "headers": headers}
        else:
            allowed = False

        if not allowed:
            response = JSONResponse(status_code=401, content={"ok": False, "error": "Unauthorized"})
            await response(scope, receive, send_with_headers)
            return
        await self.app(scope, receive, send_with_headers)


app.add_middleware(AuthGuardMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://cn-router.sianas.id", "http://localhost:8670", "http://127.0.0.1:8670"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

app.include_router(auth.router)
app.include_router(providers.router)
app.include_router(aliases.router)
app.include_router(keys.router)
app.include_router(chat.router)
app.include_router(stats.router)


@app.on_event("startup")
async def on_startup() -> None:
    init_db()


@app.get("/")
async def index():
    return FileResponse(STATIC_DIR / "index.html")


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=DEFAULT_PORT, workers=1, reload=False, proxy_headers=True, forwarded_allow_ips="127.0.0.1")
