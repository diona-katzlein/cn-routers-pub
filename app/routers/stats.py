import json
from fastapi import APIRouter
from app.core.config import DATA_DIR
from app.storage.db import get_db

router = APIRouter(prefix="/api", tags=["stats"])
SETTINGS_FILE = DATA_DIR / "settings.json"


def load_settings():
    if not SETTINGS_FILE.exists():
        return {"max_context_chars": 3800000, "upstream_timeout_sec": 300}
    try:
        d = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
        return {
            "max_context_chars": int(d.get("max_context_chars") or 3800000),
            "upstream_timeout_sec": int(d.get("upstream_timeout_sec") or 300),
        }
    except Exception:
        return {"max_context_chars": 3800000, "upstream_timeout_sec": 300}


@router.get("/settings")
async def get_settings():
    return load_settings()


@router.post("/settings")
async def save_settings(payload: dict):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    cfg = {
        "max_context_chars": max(8000, int(payload.get("max_context_chars") or 3800000)),
        "upstream_timeout_sec": max(30, int(payload.get("upstream_timeout_sec") or 300)),
    }
    SETTINGS_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    return {"ok": True, **cfg}


_RATE_CACHE = {"rate": 16200, "ts": 0.0}


async def _get_usd_idr_rate() -> int:
    import time, httpx
    now = time.time()
    if now - _RATE_CACHE["ts"] < 21600 and _RATE_CACHE["rate"] > 0:
        return int(_RATE_CACHE["rate"])
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            r = await client.get("https://open.er-api.com/v6/latest/USD")
            if r.status_code == 200:
                idr = r.json().get("rates", {}).get("IDR")
                if idr and float(idr) > 1000:
                    _RATE_CACHE["rate"] = round(float(idr))
                    _RATE_CACHE["ts"] = now
    except Exception:
        pass
    return int(_RATE_CACHE["rate"])


@router.get("/stats")
async def get_stats(period: str = "all"):
    where_sql = ""
    if period == "day":
        where_sql = "WHERE ts >= DATE_SUB(NOW(), INTERVAL 1 DAY)"
    elif period == "week":
        where_sql = "WHERE ts >= DATE_SUB(NOW(), INTERVAL 7 DAY)"
    elif period == "month":
        where_sql = "WHERE ts >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
    elif period == "year":
        where_sql = "WHERE ts >= DATE_SUB(NOW(), INTERVAL 365 DAY)"

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT COUNT(*) AS total,
                       COALESCE(SUM(input_tokens), 0) AS input_tokens,
                       COALESCE(SUM(output_tokens), 0) AS output_tokens
                FROM request_logs {where_sql}
                """
            )
            tot = cur.fetchone() or {}
            cur.execute(
                """
                SELECT COUNT(*) AS req_60s,
                       COALESCE(SUM(input_tokens + output_tokens), 0) AS tok_60s
                FROM request_logs WHERE ts >= DATE_SUB(NOW(), INTERVAL 60 SECOND)
                """
            )
            rt_60 = cur.fetchone() or {}
            cur.execute(
                """
                SELECT COUNT(DISTINCT key_name) AS users_5m,
                       COUNT(DISTINCT model) AS models_5m
                FROM request_logs WHERE ts >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
                """
            )
            rt_5m = cur.fetchone() or {}
            cur.execute(
                f"""
                SELECT COALESCE(key_name, 'Web Chat') AS key_name,
                       COUNT(*) AS requests,
                       COALESCE(SUM(input_tokens), 0) AS input_tokens,
                       COALESCE(SUM(output_tokens), 0) AS output_tokens,
                       COALESCE(SUM(input_tokens + output_tokens), 0) AS total_tokens
                FROM request_logs {where_sql}
                GROUP BY key_name
                ORDER BY total_tokens DESC
                LIMIT 10
                """
            )
            top_users = cur.fetchall() or []
            cur.execute(
                f"""
                SELECT DATE_FORMAT(ts, '%Y-%m-%d %H:%i:%s') AS ts,
                       key_name, alias_name, model, provider_name, status,
                       input_tokens, output_tokens, speed_tps, duration_ms
                FROM request_logs {where_sql} ORDER BY id DESC LIMIT 40
                """
            )
            logs = cur.fetchall() or []

    in_t = int(tot.get("input_tokens") or 0)
    out_t = int(tot.get("output_tokens") or 0)
    total_tok = in_t + out_t
    cost_usd = round((total_tok / 1_000_000) * 0.50, 4)
    usd_idr_rate = await _get_usd_idr_rate()
    cost_idr = round(cost_usd * usd_idr_rate)

    return {
        "period": period,
        "total_requests": int(tot.get("total") or 0),
        "input_tokens": in_t,
        "output_tokens": out_t,
        "total_tokens": total_tok,
        "cost_usd": cost_usd,
        "cost_idr": cost_idr,
        "usd_idr_rate": usd_idr_rate,
        "req_60s": int(rt_60.get("req_60s") or 0),
        "tok_60s": int(rt_60.get("tok_60s") or 0),
        "users_5m": int(rt_5m.get("users_5m") or 0),
        "models_5m": int(rt_5m.get("models_5m") or 0),
        "top_users": list(top_users),
        "recent_logs": list(logs),
    }


@router.get("/stats/daily")
@router.get("/daily")
async def get_daily_report(days: int = 30):
    from app.storage.db import get_db
    days = max(1, min(90, int(days)))
    rate = int(_RATE_CACHE["rate"])
    rows = []
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT DATE_FORMAT(ts, '%%Y-%%m-%%d') AS dt,
                       COUNT(*) AS requests,
                       SUM(CASE WHEN status = 200 THEN 1 ELSE 0 END) AS ok_count,
                       SUM(CASE WHEN status != 200 THEN 1 ELSE 0 END) AS err_count,
                       COALESCE(SUM(input_tokens), 0) AS input_tokens,
                       COALESCE(SUM(output_tokens), 0) AS output_tokens
                FROM request_logs
                WHERE ts >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
                GROUP BY dt
                ORDER BY dt DESC
                """,
                (days,),
            )
            for r in (cur.fetchall() or []):
                in_t = int(r.get("input_tokens") or 0)
                out_t = int(r.get("output_tokens") or 0)
                tot_t = in_t + out_t
                usd = round((tot_t / 1_000_000) * 0.50, 4)
                rows.append({
                    "date": r.get("dt"),
                    "requests": int(r.get("requests") or 0),
                    "ok_count": int(r.get("ok_count") or 0),
                    "err_count": int(r.get("err_count") or 0),
                    "input_tokens": in_t,
                    "output_tokens": out_t,
                    "total_tokens": tot_t,
                    "cost_usd": usd,
                    "cost_idr": round(usd * rate),
                })
    return {"days": days, "usd_idr_rate": rate, "rows": rows}


@router.get("/stats/models")
async def get_model_usage(period: str = "day"):
    from app.storage.db import get_db
    period_map = {
        "day": "1 DAY",
        "week": "7 DAY",
        "month": "30 DAY",
        "3m": "90 DAY",
        "7m": "210 DAY",
        "year": "365 DAY",
    }
    iv = period_map.get(period)
    where_sql = f"WHERE ts >= DATE_SUB(NOW(), INTERVAL {iv})" if iv else ""
    rate = int(_RATE_CACHE["rate"])
    rows = []
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT COALESCE(NULLIF(alias_name, ''), model) AS model_name,
                       COUNT(*) AS requests,
                       SUM(CASE WHEN status = 200 THEN 1 ELSE 0 END) AS ok_count,
                       SUM(CASE WHEN status != 200 THEN 1 ELSE 0 END) AS err_count,
                       COALESCE(SUM(input_tokens), 0) AS input_tokens,
                       COALESCE(SUM(output_tokens), 0) AS output_tokens
                FROM request_logs
                {where_sql}
                GROUP BY model_name
                ORDER BY (COALESCE(SUM(input_tokens), 0) + COALESCE(SUM(output_tokens), 0)) DESC
                LIMIT 50
                """
            )
            for r in (cur.fetchall() or []):
                in_t = int(r.get("input_tokens") or 0)
                out_t = int(r.get("output_tokens") or 0)
                tot_t = in_t + out_t
                usd = round((tot_t / 1_000_000) * 0.50, 4)
                rows.append({
                    "model": r.get("model_name") or "-",
                    "requests": int(r.get("requests") or 0),
                    "ok_count": int(r.get("ok_count") or 0),
                    "err_count": int(r.get("err_count") or 0),
                    "input_tokens": in_t,
                    "output_tokens": out_t,
                    "total_tokens": tot_t,
                    "cost_usd": usd,
                    "cost_idr": round(usd * rate),
                })
    return {"period": period, "rows": rows}
