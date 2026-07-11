"""
Pathora — API Tracing
=====================
Middleware + TraceSpan that records every request as a trace tree
with nested service spans (CV Parser, Ollama, DB, etc.)

Quick setup in main.py:
    from tracing import PathoraTracingMiddleware, trace_router
    app.add_middleware(PathoraTracingMiddleware)
    app.include_router(trace_router)

Then in any service function:
    async with TraceSpan("Ollama LLM", color="purple") as span:
        span.set_input({"model": "llama3", "prompt": prompt})
        result = await call_ollama(prompt)
        span.set_output({"tokens": result["eval_count"]})
"""

import json
import time
import uuid
from collections import deque
from contextvars import ContextVar
from typing import Any, Optional

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


# ── In-memory store (last 100 traces) ────────────────────────────────────────
_store: deque = deque(maxlen=100)
_ctx: ContextVar[Optional[dict]] = ContextVar("trace_ctx", default=None)


# ── TraceSpan — wrap any service call ────────────────────────────────────────
class TraceSpan:
    """
    Async context manager that records a named span inside the current request trace.
    Nesting is automatic — spans called inside other spans become their children.

    Args:
        service: Display name shown in the waterfall  e.g. "CV Parser", "Ollama LLM"
        color:   One of blue | purple | teal | green | amber | coral | pink | gray

    Example — Pathora CV flow:
        async def parse_cv(file: bytes):
            async with TraceSpan("CV Parser", color="amber") as span:
                span.set_input({"size_kb": len(file) // 1024, "format": "PDF"})

                async with TraceSpan("pdfminer extract", color="gray") as sub:
                    text = await extract_text(file)
                    sub.set_output({"chars": len(text)})

                async with TraceSpan("Ollama — skill extract", color="purple") as sub:
                    sub.set_input({"model": "llama3", "chars": len(text)})
                    skills = await ollama_extract_skills(text)
                    sub.set_output({"skills_found": len(skills)})

                span.set_output({"skills": skills})
                return skills
    """

    def __init__(self, service: str, color: str = "blue"):
        self.service = service
        self.color = color
        self.span_id = uuid.uuid4().hex[:8]
        self._span: dict = {}
        self._trace: Optional[dict] = None
        self._t0: float = 0.0

    async def __aenter__(self) -> "TraceSpan":
        self._trace = _ctx.get()
        self._t0 = time.perf_counter()

        if self._trace is not None:
            stack: list[str] = self._trace.setdefault("_stack", ["root"])
            self._span = {
                "id":      self.span_id,
                "parent":  stack[-1] if stack else "root",
                "service": self.service,
                "color":   self.color,
                "s":       round((self._t0 - self._trace["_t0"]) * 1000),
                "d":       0,
                "st":      200,
                "in":      {},
                "out":     {},
            }
            stack.append(self.span_id)
        return self

    # ── Helpers you call inside the `with` block ──────────────────────────
    def set_input(self, data: Any) -> None:
        """Record the input payload for this span."""
        if self._trace:
            self._span["in"] = _clean(data)

    def set_output(self, data: Any) -> None:
        """Record the output/result for this span."""
        if self._trace:
            self._span["out"] = _clean(data)

    def set_status(self, code: int) -> None:
        """Override HTTP status (default 200). Use 500 for errors."""
        if self._trace:
            self._span["st"] = code

    async def __aexit__(self, exc_type, exc_val, _tb):
        if self._trace is not None:
            self._span["d"] = round((time.perf_counter() - self._t0) * 1000)
            if exc_type is not None:
                self._span["st"] = 500
                self._span.setdefault("out", {})["error"] = str(exc_val)
            self._trace["spans"].append(self._span)
            stack: list = self._trace.get("_stack", [])
            if stack and stack[-1] == self.span_id:
                stack.pop()
        return False   # never suppress exceptions


# ── Middleware ────────────────────────────────────────────────────────────────
class PathoraTracingMiddleware(BaseHTTPMiddleware):
    """
    Records every HTTP request as a root trace.
    Add once in main.py:  app.add_middleware(PathoraTracingMiddleware)
    """

    _SKIP = {"/health", "/api/traces", "/docs", "/openapi.json", "/redoc", "/favicon.ico"}

    async def dispatch(self, request: Request, call_next):
        if request.url.path in self._SKIP:
            return await call_next(request)

        t0 = time.perf_counter()
        trace_id = uuid.uuid4().hex[:12]

        # Read body once (Starlette caches it after this)
        raw = await request.body()
        try:
            body = json.loads(raw) if raw else {}
        except Exception:
            body = {"_raw": raw[:200].decode(errors="replace")}

        trace: dict = {
            "id":   trace_id,
            "_t0":  t0,
            "_stack": ["root"],
            "name": f"{request.method} {request.url.path}",
            "ms":   0,
            "spans": [{
                "id":     "root",
                "parent": None,
                "service": "API Gateway",
                "color":  "blue",
                "s": 0, "d": 0, "st": 200,
                "in": {
                    "method": request.method,
                    "path":   request.url.path,
                    "query":  dict(request.query_params),
                    "body":   _clean(body),
                },
                "out": {},
            }],
        }

        token = _ctx.set(trace)
        try:
            response = await call_next(request)
            ms = round((time.perf_counter() - t0) * 1000)
            trace["ms"] = ms
            trace["spans"][0]["d"] = ms
            trace["spans"][0]["st"] = response.status_code
            trace["spans"][0]["out"] = {"status": response.status_code}
            response.headers["X-Trace-Id"] = trace_id
            return response

        except Exception as exc:
            ms = round((time.perf_counter() - t0) * 1000)
            trace["ms"] = ms
            trace["spans"][0]["d"] = ms
            trace["spans"][0]["st"] = 500
            trace["spans"][0]["out"] = {"error": str(exc)}
            raise

        finally:
            _store.append({k: v for k, v in trace.items() if not k.startswith("_")})
            _ctx.reset(token)


# ── Traces API router ─────────────────────────────────────────────────────────
trace_router = APIRouter(tags=["dev-tools"])

@trace_router.get("/api/traces", summary="List recent API traces (dev only)")
async def list_traces():
    """Returns up to 100 recent traces, newest first. Consumed by TracePanel.jsx."""
    return JSONResponse(list(reversed(list(_store))))

@trace_router.delete("/api/traces", summary="Clear all traces")
async def clear_traces():
    _store.clear()
    return {"cleared": True}


# ── Private helpers ───────────────────────────────────────────────────────────
def _clean(data: Any, _d: int = 0) -> Any:
    """Make data JSON-safe and trim large values so the panel stays readable."""
    if _d > 5:
        return "…"
    if data is None or isinstance(data, (bool, int, float)):
        return data
    if isinstance(data, str):
        return data if len(data) <= 150 else data[:150] + "…"
    if isinstance(data, bytes):
        return f"<bytes {len(data)}>"
    if isinstance(data, (list, tuple)):
        items = [_clean(x, _d + 1) for x in data[:8]]
        if len(data) > 8:
            items.append(f"… {len(data) - 8} more")
        return items
    if isinstance(data, dict):
        return {k: _clean(v, _d + 1) for k, v in list(data.items())[:20]}
    try:
        return str(data)[:150]
    except Exception:
        return "[unserializable]"
