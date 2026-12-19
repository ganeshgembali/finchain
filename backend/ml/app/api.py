"""FastAPI application factory."""
from __future__ import annotations

import hmac
import logging
import re
import uuid
from typing import Any

from fastapi import Depends, FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import Settings, get_settings
from .explain import ExplanationError
from .model_store import ModelLoadError, load_bundle
from .schemas import PredictRequest, PredictResponse
from .service import PredictionService

log = logging.getLogger("ml")
SAFE_REQUEST_ID = re.compile(r"^[A-Za-z0-9._-]{8,128}$")
SERVICE_NAME = "udyamflow-ml"


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, details: Any = None):
        self.status, self.code, self.message, self.details = status, code, message, details


def _ok(request: Request, data: Any, message: str = "Request completed successfully") -> dict[str, Any]:
    return {"success": True, "data": data, "message": message, "requestId": request.state.request_id}


def _fail(request: Request, status: int, code: str, message: str, details: Any = None) -> JSONResponse:
    err: dict[str, Any] = {"code": code, "message": message}
    if details is not None:
        err["details"] = details
    rid = getattr(request.state, "request_id", None)
    return JSONResponse(
        status_code=status,
        content={"success": False, "error": err, "requestId": rid},
        headers={"X-Request-Id": rid} if rid else None,
    )


def create_app(settings: Settings | None = None, service: PredictionService | None = None) -> FastAPI:
    """Build the app. `service` can be injected (tests); otherwise artifacts are loaded from settings."""
    settings = settings or get_settings()
    logging.basicConfig(level=settings.LOG_LEVEL.upper())

    app = FastAPI(
        title="UDYAMFLOW ML risk service",
        version="1.1.0",
        description="Internal service. Called only by the Express API, never by browsers.",
        docs_url=None,  # no public Swagger UI on an internal service
        redoc_url=None,
        openapi_url=None,
    )
    app.state.service = service
    app.state.load_error = None
    if service is None:
        try:
            bundle = load_bundle(settings.artifacts_path)
            app.state.service = PredictionService(
                bundle, settings.RISK_MEDIUM_THRESHOLD, settings.RISK_HIGH_THRESHOLD
            )
            log.info("model loaded: %s", app.state.service.model_version)
        except ModelLoadError as exc:
            app.state.load_error = str(exc)
            log.error("model not loaded: %s", exc)

    @app.middleware("http")
    async def request_id(request: Request, call_next):
        inbound = request.headers.get("x-request-id", "")
        rid = inbound if SAFE_REQUEST_ID.match(inbound) else str(uuid.uuid4())
        request.state.request_id = rid
        response = await call_next(request)
        response.headers["X-Request-Id"] = rid
        response.headers["Cache-Control"] = "no-store"
        return response

    def require_token(authorization: str | None = Header(default=None)) -> None:
        expected = f"Bearer {settings.ML_SERVICE_TOKEN}"
        if not authorization or not hmac.compare_digest(authorization.encode(), expected.encode()):
            raise ApiError(401, "UNAUTHORIZED", "Missing or invalid service token")

    def loaded(request: Request) -> PredictionService:
        svc: PredictionService | None = request.app.state.service
        if svc is None:
            raise ApiError(503, "MODEL_NOT_LOADED", "The model is not available")
        return svc

    @app.exception_handler(ApiError)
    async def _api_error(request: Request, exc: ApiError):
        return _fail(request, exc.status, exc.code, exc.message, exc.details)

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError):
        details = [
            {"location": str(e["loc"][0]) if e["loc"] else "body",
             "path": ".".join(str(p) for p in e["loc"][1:]),
             "message": e["msg"]}
            for e in exc.errors()
        ]
        return _fail(request, 400, "VALIDATION_ERROR", "Request validation failed", details)

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException):
        code = {404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}.get(exc.status_code, "HTTP_ERROR")
        return _fail(request, exc.status_code, code, "Not found" if exc.status_code == 404 else "Request failed")

    @app.exception_handler(ExplanationError)
    async def _explain_error(request: Request, exc: ExplanationError):
        log.error("explanation failed: %s", exc)
        return _fail(request, 500, "EXPLANATION_FAILED", "The explanation could not be produced")

    @app.exception_handler(Exception)
    async def _unexpected(request: Request, exc: Exception):
        log.exception("unhandled error")  # details stay in the server log
        return _fail(request, 500, "INTERNAL_ERROR", "Internal server error")

    @app.get("/health")
    async def health(request: Request):
        svc: PredictionService | None = request.app.state.service
        body = _ok(request, {"status": "ok" if svc else "degraded", "service": SERVICE_NAME, "modelLoaded": svc is not None})
        return JSONResponse(status_code=200 if svc else 503, content=body)

    @app.get("/model/info", dependencies=[Depends(require_token)])
    async def model_info(request: Request):
        svc = loaded(request)
        m = svc.bundle.metadata
        return _ok(request, {
            "modelVersion": m["modelVersion"],
            "modelType": m["modelType"],
            "trainedAt": m["trainedAt"],
            "explainability": m["explainability"],
            "features": m["features"],
            "riskThresholds": {"medium": svc.medium, "high": svc.high},
            "dataset": {k: m["dataset"][k] for k in ("synthetic", "samples", "seed", "observedDefaultRate", "splits")},
            "selection": {"selected": m["selection"]["selected"], "reason": m["selection"]["reason"]},
            "disclaimer": m["disclaimer"],
        })

    @app.get("/model/metrics", dependencies=[Depends(require_token)])
    async def model_metrics(request: Request):
        svc = loaded(request)
        m = svc.bundle.metadata
        return _ok(request, {
            "modelVersion": m["modelVersion"],
            "selection": m["selection"],
            "candidates": m["candidates"],
            "validation": m["validation"],
            "test": m["test"],
            "riskBands": m["riskBands"],
        })

    @app.get("/model/feature-importance", dependencies=[Depends(require_token)])
    async def feature_importance(request: Request):
        svc = loaded(request)
        m = svc.bundle.metadata
        return _ok(request, {
            "method": m["explainability"],
            "modelVersion": m["modelVersion"],
            "importance": m["globalImportance"],
        })

    @app.post("/predict", response_model=None, dependencies=[Depends(require_token)])
    async def predict(request: Request, body: PredictRequest):
        svc = loaded(request)
        result = PredictResponse(**svc.predict(body.model_dump()))
        return _ok(request, result.model_dump(), "Risk assessment completed")

    return app
