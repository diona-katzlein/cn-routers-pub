import json
from typing import Any, Dict, List
from fastapi import APIRouter
from app.core.config import DATA_DIR

router = APIRouter(prefix="/api/aliases", tags=["aliases"])
ALIASES_FILE = DATA_DIR / "aliases.json"
BANSOS_FILE = DATA_DIR / "bansos_aliases.json"


def load_bansos() -> List[str]:
    if not BANSOS_FILE.exists():
        return []
    try:
        data = json.loads(BANSOS_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def save_bansos(items: List[str]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BANSOS_FILE.write_text(json.dumps(sorted(set(items)), indent=2), encoding="utf-8")


def load_aliases() -> Dict[str, str]:
    if not ALIASES_FILE.exists():
        return {}
    try:
        return json.loads(ALIASES_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_aliases(data: Dict[str, str]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    ALIASES_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")


@router.get("")
async def list_aliases():
    return {"aliases": load_aliases(), "bansos": load_bansos()}


@router.post("")
async def set_alias(payload: Dict[str, Any]):
    alias = str(payload.get("alias") or "").strip()
    raw_targets = payload.get("targets") or payload.get("target") or []
    if isinstance(raw_targets, str):
        targets = [t.strip() for t in raw_targets.split(",") if t.strip()]
    elif isinstance(raw_targets, list):
        targets = [str(t).strip() for t in raw_targets if str(t).strip()]
    else:
        targets = []
    if not alias or not targets:
        return {"ok": False, "error": "Alias dan minimal 1 target wajib diisi"}
    data = load_aliases()
    data[alias] = targets
    save_aliases(data)
    bansos = set(load_bansos())
    if payload.get("bansos"):
        bansos.add(alias)
    else:
        bansos.discard(alias)
    save_bansos(list(bansos))
    return {"ok": True, "aliases": data, "bansos": sorted(bansos)}


@router.post("/delete")
async def delete_alias(payload: Dict[str, Any]):
    alias = str(payload.get("alias") or "").strip()
    data = load_aliases()
    data.pop(alias, None)
    save_aliases(data)
    bansos = [x for x in load_bansos() if x != alias]
    save_bansos(bansos)
    return {"ok": True}
