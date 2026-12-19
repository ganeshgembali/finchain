"""Runtime settings, read from environment variables (and an optional .env file)."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ML_ROOT = Path(__file__).resolve().parent.parent

# Default cut-offs on the predicted default probability. They are documented in the README and
# evaluated on held-out data during training (see "risk bands" in the training report).
DEFAULT_MEDIUM_THRESHOLD = 0.15
DEFAULT_HIGH_THRESHOLD = 0.40


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=True)

    ML_SERVICE_TOKEN: str = Field(min_length=16)
    ML_SERVICE_HOST: str = "127.0.0.1"
    ML_SERVICE_PORT: int = Field(default=8001, ge=1, le=65535)
    ML_ARTIFACTS_DIR: str = "artifacts"
    RISK_MEDIUM_THRESHOLD: float = Field(default=DEFAULT_MEDIUM_THRESHOLD, gt=0, lt=1)
    RISK_HIGH_THRESHOLD: float = Field(default=DEFAULT_HIGH_THRESHOLD, gt=0, lt=1)
    LOG_LEVEL: str = "INFO"

    @model_validator(mode="after")
    def _thresholds_ordered(self) -> "Settings":
        if self.RISK_MEDIUM_THRESHOLD >= self.RISK_HIGH_THRESHOLD:
            raise ValueError("RISK_MEDIUM_THRESHOLD must be lower than RISK_HIGH_THRESHOLD")
        return self

    @property
    def artifacts_path(self) -> Path:
        p = Path(self.ML_ARTIFACTS_DIR)
        return p if p.is_absolute() else ML_ROOT / p


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
