# Architecture

## Overview

Pathora is a client-server app: a React SPA talking to a FastAPI backend over REST.
The backend does not train or host any ML model itself — "AI" here means LLM
prompting (via a local Ollama model or the Hugging Face Inference API), not a
custom-trained classifier.

```
┌─────────────┐        REST/JSON        ┌──────────────┐        HTTP        ┌─────────────┐
│   frontend   │  ───────────────────►  │   backend    │  ───────────────►  │   Ollama /   │
│  (React SPA) │  ◄───────────────────  │  (FastAPI)   │  ◄───────────────  │  HF Inference│
└─────────────┘                         └──────┬───────┘                   └─────────────┘
                                                │
                                                ▼
                                          ┌───────────┐
                                          │  SQLite   │
                                          └───────────┘
```

## Backend layers

```
routers/    → HTTP layer only: parses the request, calls a service, shapes the response.
services/   → business logic, one subpackage per domain (llm, parser, exam, recommendation).
schemas/    → Pydantic request/response models (API contract).
models/     → SQLAlchemy ORM models (persistence).
core/       → cross-cutting concerns: config, db session, auth/JWT, logging.
prompts/    → LLM prompt templates as plain text, loaded by services.prompt_loader.
```

A router never talks to the database or the LLM directly — it goes through a
service. This keeps the HTTP concerns (status codes, validation) separate from
the actual logic, and makes the logic testable without spinning up a request.

## Request flow (main user journey)

```
POST /auth/register | /auth/login        → JWT
POST /upload                              → save file, extract text, parse with LLM → Session row
GET  /predict/{id}                        → LLM predicts top-3 job titles
POST /predict/{id}/choose                 → user picks one
POST /exam/{id}/generate                  → LLM generates MCQ + essay questions per skill (parallel)
POST /exam/{id}/submit                    → store answers
POST /evaluate/{id}                       → LLM scores each answer → Result row
GET  /recommend/{id}                      → LLM suggests topics to study next
GET  /history[, /{id}]                    → list/inspect past sessions
```

Every step that calls the LLM is cached on the `Session`/`Result` row
(`predicted_titles`, `exam`, `result`), so re-requesting the same endpoint
returns the stored value instead of re-calling the model.

## Why no Repository Pattern / Celery / RAG layer

These were considered and deliberately left out:

- **Repository pattern**: with 3 simple ORM models and services already calling
  SQLAlchemy directly, an extra repository layer would be indirection without a
  second data source or complex query reuse to justify it.
- **Celery/Redis task queue**: LLM calls are already `async`/non-blocking within
  the request-response cycle; there's no long-running job that outlives a
  request today.
- **A `rag/`/`agents/`/`embeddings/` folder**: the project doesn't do retrieval-
  augmented generation or agentic tool use — it's single-shot prompting. Empty
  folders for capabilities that don't exist would misrepresent the system.

If the project grows (e.g. batch exam generation, a vector-search-backed course
catalog), these are the natural next layers to add — not before they're needed.

## Observability

- `tracing.py` (`PathoraTracingMiddleware` + `TraceSpan`) — request/LLM-call
  tracing exposed at `GET /api/traces` for local debugging (see `frontend`'s
  `TracePanel`, dev-only).
- `core/logging_config.py` — standard `logging` to stdout, the right sink for a
  containerized process; log aggregation is the platform's job, not the app's.
- `GET /health` — liveness check, also used by the Docker healthcheck.
