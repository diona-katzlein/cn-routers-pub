import os
from contextlib import contextmanager
from pathlib import Path
import pymysql
import pymysql.cursors

_ENV_FILE = Path(__file__).resolve().parent.parent.parent / ".env"
if _ENV_FILE.exists():
    for _line in _ENV_FILE.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip())

MYSQL_CFG = {
    "host": os.environ.get("MYSQL_HOST", "127.0.0.1"),
    "port": int(os.environ.get("MYSQL_PORT", "3306")),
    "user": os.environ.get("MYSQL_USER", "root"),
    "password": os.environ.get("MYSQL_PASSWORD", "1234567890"),
    "database": os.environ.get("MYSQL_DATABASE", "cn_router"),
    "charset": "utf8mb4",
    "cursorclass": pymysql.cursors.DictCursor,
    "autocommit": True,
}


def init_db() -> None:
    """Inisialisasi database MySQL cn_router, tabel request_logs, & retensi 30 hari."""
    conn = pymysql.connect(
        host=MYSQL_CFG["host"],
        port=MYSQL_CFG["port"],
        user=MYSQL_CFG["user"],
        password=MYSQL_CFG["password"],
        charset="utf8mb4",
        autocommit=True,
    )
    try:
        with conn.cursor() as cur:
            cur.execute("CREATE DATABASE IF NOT EXISTS cn_router CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            cur.execute("USE cn_router")
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS request_logs (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    ts DATETIME NOT NULL,
                    key_name VARCHAR(120) DEFAULT 'Web Chat',
                    alias_name VARCHAR(160) DEFAULT '',
                    model VARCHAR(160),
                    provider_name VARCHAR(120),
                    status INT DEFAULT 200,
                    input_tokens INT DEFAULT 0,
                    output_tokens INT DEFAULT 0,
                    speed_tps DOUBLE DEFAULT 0.0,
                    duration_ms INT DEFAULT 0,
                    INDEX idx_ts (ts),
                    INDEX idx_key (key_name)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """
            )
            cur.execute("DELETE FROM request_logs WHERE ts < DATE_SUB(NOW(), INTERVAL 30 DAY)")
    finally:
        conn.close()


@contextmanager
def get_db():
    conn = pymysql.connect(**MYSQL_CFG)
    try:
        yield conn
    finally:
        conn.close()
