"""ASGI entry point: `uvicorn app.main:app`. Requires ML_SERVICE_TOKEN in the environment."""
from .api import create_app

app = create_app()
