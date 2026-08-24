from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    host: str = "0.0.0.0"
    port: int = 8787
    database_url: str = f"sqlite:///{(DATA_DIR / 'app.sqlite').as_posix()}"
    session_cookie: str = "lm_session"
    session_days: int = 7
    # Set COOKIE_SECURE=true behind HTTPS in production.
    cookie_secure: bool = False
    # Comma-separated origins via env CORS_ORIGINS_CSV (optional).
    cors_origins_csv: str = Field(default="", validation_alias="CORS_ORIGINS_CSV")
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    cors_origin_regex: str = (
        r"https?://("
        r"localhost|127\.0\.0\.1|"
        r"192\.168\.\d{1,3}\.\d{1,3}|"
        r"10\.\d{1,3}\.\d{1,3}\.\d{1,3}|"
        r"172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}|"
        r"[a-z0-9-]+\.onrender\.com"
        r")(:\d+)?$"
    )
    max_participants: int = 6
    bcrypt_rounds: int = 12
    default_user_email: str = "demo@localmeet.test"
    # Optional shared secret for /api/cron/* (Render / GitHub Actions).
    cron_secret: str = Field(default="", validation_alias="CRON_SECRET")

    @model_validator(mode="after")
    def apply_cors_csv(self):
        if self.cors_origins_csv.strip():
            self.cors_origins = [o.strip() for o in self.cors_origins_csv.split(",") if o.strip()]
        return self


settings = Settings()