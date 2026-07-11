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
uvicorn main:app --reload --port 8000
```

API docs at: http://localhost:7000/docs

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
│   └── security.py          # JWT + bcrypt
├── models/
│   ├── user.py
│   ├── session.py
│   └── result.py
├── routers/
│   ├── auth.py
│   ├── upload.py
│   ├── predict.py
│   ├── exam.py
│   ├── evaluate.py
│   ├── recommend.py
│   └── history.py
├── services/
│   ├── llm_service.py       # Ollama client
│   ├── file_service.py      # PDF/DOCX extraction
│   ├── parser_service.py    # CV/JD parsing
│   ├── exam_service.py      # Exam generation
│   ├── evaluator_service.py # Answer evaluation
│   └── recommend_service.py # Topic recommendations
└── prompts/                 # All LLM prompt templates
    ├── extract_cv.txt
    ├── extract_jd.txt
    ├── predict_title.txt
    ├── gen_mcq.txt
    ├── gen_essay.txt
    ├── evaluate_mcq.txt
    ├── evaluate_essay.txt
    └── recommend.txt
```