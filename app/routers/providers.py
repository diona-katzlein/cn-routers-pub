import json
import uuid
from typing import Any, Dict, List
import httpx
from fastapi import APIRouter
from app.core.config import DATA_DIR, PROVIDERS_FILE

router = APIRouter(prefix="/api/providers", tags=["providers"])


def load_providers() -> List[Dict[str, Any]]:
    if not PROVIDERS_FILE.exists():
        return []
    try:
        return json.loads(PROVIDERS_FILE.read_text(encoding="utf-8"))
    except Exception:
        return []


def save_providers(items: List[Dict[str, Any]]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    PROVIDERS_FILE.write_text(json.dumps(items, indent=2), encoding="utf-8")


@router.get("")
async def list_providers():
    items = load_providers()
    safe = []
    for p in items:
        k = str(p.get("api_key") or "")
        masked = f"{k[:6]}••••{k[-4:]}" if len(k) > 10 else "••••"
        safe.append({**p, "api_key_masked": masked, "api_key": ""})
    return {"providers": safe}


@router.post("")
async def add_provider(payload: Dict[str, Any]):
    items = load_providers()
    raw_models = payload.get("models") or []
    if isinstance(raw_models, str):
        models = [m.strip() for m in raw_models.split(",") if m.strip()]
    else:
        models = [str(m).strip() for m in raw_models if str(m).strip()]
    entry = {
        "id": str(payload.get("id") or f"cn-{uuid.uuid4().hex[:8]}"),
        "name": str(payload.get("name") or "CN Provider").strip(),
        "base_url": str(payload.get("base_url") or "").strip().rstrip("/"),
        "api_key": str(payload.get("api_key") or "").strip(),
        "priority": int(payload.get("priority") or 10),
        "enabled": bool(payload.get("enabled", True)),
        "models": models,
    }
    items.append(entry)
    save_providers(items)
    return {"ok": True, "id": entry["id"]}


@router.post("/update")
async def update_provider(payload: Dict[str, Any]):
    pid = str(payload.get("id") or "")
    items = load_providers()
    for p in items:
        if p.get("id") == pid:
            if payload.get("name"):
                p["name"] = str(payload["name"]).strip()
            if payload.get("base_url"):
                p["base_url"] = str(payload["base_url"]).strip().rstrip("/")
            if payload.get("api_key"):
                p["api_key"] = str(payload["api_key"]).strip()
            if "priority" in payload:
                p["priority"] = int(payload["priority"] or 10)
            if "models" in payload:
                rm = payload["models"]
                p["models"] = [m.strip() for m in rm.split(",") if m.strip()] if isinstance(rm, str) else rm
            save_providers(items)
            return {"ok": True}
    return {"ok": False, "error": "Provider tidak ditemukan"}


@router.post("/fetch-row")
async def fetch_row_models(payload: Dict[str, Any]):
    pid = str(payload.get("id") or "")
    items = load_providers()
    for p in items:
        if p.get("id") == pid:
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    r = await client.get(f"{p['base_url']}/models", headers={"Authorization": f"Bearer {p['api_key']}"})
                    if r.status_code == 200:
                        models = [str(m.get("id")) for m in (r.json().get("data") or []) if m.get("id")]
                        if models:
                            p["models"] = models
                            save_providers(items)
                        return {"ok": True, "count": len(models)}
                    return {"ok": False, "error": f"HTTP {r.status_code}"}
            except Exception as exc:
                return {"ok": False, "error": str(exc)}
    return {"ok": False, "error": "Provider tidak ditemukan"}


@router.post("/fetch-models")
async def fetch_provider_models(payload: Dict[str, Any]):
    """Ambil otomatis daftar id model dari endpoint /models provider."""
    base_url = str(payload.get("base_url") or "").strip().rstrip("/")
    api_key = str(payload.get("api_key") or "").strip()
    if not base_url:
        return {"ok": False, "error": "Base URL wajib diisi", "models": []}
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            r = await client.get(f"{base_url}/models", headers={"Authorization": f"Bearer {api_key}"})
            if r.status_code != 200:
                return {"ok": False, "error": f"HTTP {r.status_code}", "models": []}
            data = r.json()
            models = [str(m.get("id")) for m in (data.get("data") or []) if m.get("id")]
            return {"ok": True, "models": models}
    except Exception as exc:
        return {"ok": False, "error": str(exc), "models": []}


@router.get("/export")
async def export_providers():
    """Export/backup seluruh konfigurasi Providers & Pool."""
    return {"providers": load_providers()}


@router.post("/import")
async def import_providers(payload: Dict[str, Any]):
    """Restore konfigurasi Providers & Pool dari backup JSON."""
    items = payload.get("providers")
    if not isinstance(items, list):
        return {"ok": False, "error": "Format backup tidak valid."}
    save_providers(items)
    return {"ok": True, "count": len(items)}


@router.post("/toggle")
async def toggle_provider(payload: Dict[str, Any]):
    pid = str(payload.get("id") or "")
    items = load_providers()
    for p in items:
        if p.get("id") == pid:
            p["enabled"] = bool(payload.get("enabled", True))
            p["disable_reason"] = "" if p["enabled"] else str(payload.get("reason") or "").strip()
            save_providers(items)
            return {"ok": True, "enabled": p["enabled"], "disable_reason": p["disable_reason"]}
    return {"ok": False, "error": "Provider tidak ditemukan"}


@router.post("/priority")
async def set_provider_priority(payload: Dict[str, Any]):
    pid = str(payload.get("id") or "")
    pri = int(payload.get("priority") or 10)
    items = load_providers()
    for p in items:
        if p.get("id") == pid:
            p["priority"] = pri
            save_providers(items)
            return {"ok": True, "priority": pri}
    return {"ok": False, "error": "Provider tidak ditemukan"}


@router.post("/bulk-import")
async def bulk_import_providers(payload: Dict[str, Any]):
    import uuid
    prefix = str(payload.get("prefix") or "Provider").strip()
    base_url = str(payload.get("base_url") or "").strip().rstrip("/")
    keys = [str(k).strip() for k in (payload.get("keys") or []) if str(k).strip()]
    models = [str(m).strip() for m in (payload.get("models") or []) if str(m).strip()]
    start_prio = int(payload.get("priority") or 10)
    if not base_url or not keys:
        return {"ok": False, "error": "Base URL dan minimal 1 API key wajib ada"}
    items = load_providers()
    existing_keys = {(p.get("base_url"), p.get("api_key")) for p in items}
    import re
    max_num = 0
    pat = re.compile(rf"^{re.escape(prefix)}\s*#(\d+)$", re.IGNORECASE)
    for p in items:
        m = pat.match(str(p.get("name") or "").strip())
        if m:
            max_num = max(max_num, int(m.group(1)))
    added = 0
    next_num = max_num + 1
    for k in keys:
        if (base_url, k) in existing_keys:
            continue
        items.append({
            "id": uuid.uuid4().hex[:10],
            "name": f"{prefix} #{next_num}",
            "base_url": base_url,
            "api_key": k,
            "priority": start_prio,
            "models": models,
            "enabled": True,
        })
        next_num += 1
        added += 1
    save_providers(items)
    return {"ok": True, "added": added, "skipped": len(keys) - added}


@router.post("/test")
async def test_providers(payload: Dict[str, Any]):
    import asyncio, time, httpx
    pids = set(payload.get("provider_ids") or [])
    model = str(payload.get("model") or "").strip()
    prompt = str(payload.get("prompt") or "Balas singkat: OK").strip()
    if not model:
        return {"ok": False, "error": "Model wajib dipilih"}
    targets = [p for p in load_providers() if p.get("enabled", True) and (not pids or p.get("id") in pids) and model in (p.get("models") or [])]
    if not targets:
        return {"ok": False, "error": "Tidak ada provider yang cocok dengan model tersebut"}

    async def _probe(p: Dict[str, Any]):
        t0 = time.perf_counter()
        url = str(p.get("base_url") or "").rstrip("/") + "/chat/completions"
        headers = {"Authorization": f"Bearer {p.get('api_key', '')}", "Content-Type": "application/json"}
        body = {"model": model, "messages": [{"role": "user", "content": prompt}], "max_tokens": 32, "stream": False}
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                r = await client.post(url, headers=headers, json=body)
            ms = int((time.perf_counter() - t0) * 1000)
            if r.status_code == 200:
                d = r.json()
                txt = (d.get("choices") or [{}])[0].get("message", {}).get("content", "")
                return {"id": p["id"], "name": p["name"], "ok": True, "status": 200, "latency_ms": ms, "reply": str(txt)[:160]}
            return {"id": p["id"], "name": p["name"], "ok": False, "status": r.status_code, "latency_ms": ms, "reply": r.text[:160]}
        except Exception as e:
            ms = int((time.perf_counter() - t0) * 1000)
            return {"id": p["id"], "name": p["name"], "ok": False, "status": 0, "latency_ms": ms, "reply": str(e)[:160]}

    results = await asyncio.gather(*[_probe(p) for p in targets])
    return {"ok": True, "results": results}


@router.post("/delete")
async def delete_provider(payload: Dict[str, Any]):
    pid = str(payload.get("id") or "")
    items = [p for p in load_providers() if p.get("id") != pid]
    save_providers(items)
    return {"ok": True}
