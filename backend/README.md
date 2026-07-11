# AI Career Assistant — Backend

FastAPI + SQLite + Ollama (gemma:4b)

## Prerequisites

- Python 3.11+
- [Ollama](https://ollama.com) installed and running locally
- gemma:4b pulled: `ollama pull gemma:4b`

## Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env           # edit SECRET_KEY at minimum
```

## Run

```bash
uvicorn main:app --reload --port 7000
```

API docs at: http://localhost:7000/docs

Or via Docker Compose from the repo root — see the [root README](../README.md#option-1-docker-compose-backend--frontend--ollama).

## Tests

```bash
pip install -r requirements-dev.txt
pytest
```

`tests/` covers the health check and the full auth flow (register, login,
duplicate email, invalid credentials, `/me`). Each test gets an isolated
SQLite file (`test.db`), created and torn down per test — see
`tests/conftest.py`.

## API Flow

```
POST /auth/register          → get JWT token
POST /auth/login             → get JWT token

POST /upload                 → upload CV or JD (multipart/form-data)
                               returns session_id + extracted_info

GET  /predict/{session_id}   → get top 3 job title predictions
POST /predict/{session_id}/choose  → user selects a title

POST /exam/{session_id}/generate  → generate shuffled MCQ + essay questions
POST /exam/{session_id}/submit    → submit answers { question_id: answer }

POST /evaluate/{session_id}  → evaluate answers, returns score + feedback

GET  /recommend/{session_id} → get course topic recommendations

GET  /history                → list all past sessions
GET  /history/{session_id}   → full session detail
```

## Project Structure

```
backend/
├── main.py                  # FastAPI app + lifespan
├── core/
│   ├── config.py            # Settings (pydantic-settings)
│   ├── database.py          # Async SQLAlchemy engine
│   ├── security.py          # JWT + bcrypt
│   ├── logging_config.py    # Console logging setup
│   └── timing.py            # measure() context manager
├── models/                  # SQLAlchemy ORM models
│   ├── user.py
│   ├── session.py
│   └── result.py
├── schemas/                 # Pydantic request/response models
│   ├── auth.py
│   ├── upload.py
│   ├── predict.py
│   ├── exam.py
│   └── evaluate.py
├── routers/                 # API layer only — no business logic
│   ├── auth.py
│   ├── upload.py
│   ├── predict.py
│   ├── exam.py
│   ├── evaluate.py
│   ├── recommend.py
│   └── history.py
├── services/                 # Business logic, grouped by domain
│   ├── prompt_loader.py       # shared prompts/*.txt loader
│   ├── llm/
│   │   └── client.py          # Ollama / HF Inference client
│   ├── parser/
│   │   ├── file_service.py    # PDF/DOCX text extraction + upload storage
│   │   └── service.py         # CV/JD parsing, title prediction
│   ├── exam/
│   │   ├── generator.py       # Exam question generation
│   │   └── evaluator.py       # Answer evaluation/scoring
│   └── recommendation/
│       └── service.py         # Course topic recommendations
├── tests/                    # pytest suite (health + auth flow)
└── prompts/                  # All LLM prompt templates
    ├── extract_cv.txt
    ├── extract_jd.txt
    ├── predict_title.txt
    ├── gen_skill.txt
    ├── evaluate_mcq.txt
    ├── evaluate_essay.txt
    └── recommend.txt
```

See [`docs/architecture.md`](../docs/architecture.md) and [`docs/api.md`](../docs/api.md) for more detail.