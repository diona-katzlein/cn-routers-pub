from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
STATIC_DIR = BASE_DIR / "static"

DB_PATH = DATA_DIR / "cn_router.db"
PROVIDERS_FILE = DATA_DIR / "providers.json"
KEYS_FILE = DATA_DIR / "api-keys.json"

DEFAULT_PORT = 8670
COOLDOWN_SECONDS = 60
