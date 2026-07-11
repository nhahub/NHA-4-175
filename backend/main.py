import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.database import init_db
from core.config import settings
from core.logging_config import setup_logging
from tracing import PathoraTracingMiddleware, trace_router
from routers import auth, upload, predict, exam, evaluate, recommend, history

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    await init_db()
    logger.info("Pathora backend started (llm_provider=%s, model=%s)", settings.LLM_PROVIDER, settings.OLLAMA_MODEL)
    yield


app = FastAPI(
    title="AI Career Assistant API",
    version="1.0.0",
    description="Backend for CV/JD parsing, exam generation, evaluation, and course recommendations",
    lifespan=lifespan,
)

# Tracing must be added FIRST so it wraps every other middleware
app.add_middleware(PathoraTracingMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(trace_router)
app.include_router(auth.router)
app.include_router(upload.router)
app.include_router(predict.router)
app.include_router(exam.router)
app.include_router(evaluate.router)
app.include_router(recommend.router)
app.include_router(history.router)


@app.get("/health")
async def health():
    return {"status": "ok", "model": settings.OLLAMA_MODEL}