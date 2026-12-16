import os
from functools import lru_cache
from pathlib import Path


def _load_dotenv(path: Path) -> None:
    """Minimal .env reader so the service needs no extra dependency."""
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


class Settings:
    def __init__(self) -> None:
        _load_dotenv(Path(__file__).resolve().parents[1] / ".env")
        origins = os.getenv("CORS_ORIGINS", "http://localhost:3001,http://127.0.0.1:3001")
        self.cors_origins = [o.strip() for o in origins.split(",") if o.strip()]
        self.max_upload_bytes = int(float(os.getenv("MAX_UPLOAD_MB", "20")) * 1024 * 1024)


@lru_cache
def get_settings() -> Settings:
    return Settings()
