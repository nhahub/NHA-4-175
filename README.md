# Pathora — AI Career Assistant

[![CI](https://github.com/nhahub/NHA-4-175/actions/workflows/ci.yml/badge.svg)](https://github.com/nhahub/NHA-4-175/actions/workflows/ci.yml)

An AI-powered career assistant that takes a candidate's CV and a target job description, predicts the best-fit job title, generates a tailored exam (MCQ + essay), evaluates the answers with an LLM, and recommends courses to close skill gaps.

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy (async) + SQLite, JWT auth, Ollama (local LLM) or Hugging Face
- **Frontend**: React 19 + Vite, React Router, Axios

## Project Structure

```
.
├── backend/     # FastAPI API — auth, CV/JD parsing, exam generation, evaluation, recommendations
└── frontend/    # React SPA client
```

See [backend/README.md](backend/README.md) for the API flow, [docs/architecture.md](docs/architecture.md) for the system design, and [docs/api.md](docs/api.md) for the endpoint reference.

## Getting Started

### Option 1: Docker Compose (backend + frontend + Ollama)

```bash
cp backend/.env.example backend/.env   # edit SECRET_KEY at minimum
docker compose up --build
```

Backend: http://localhost:7000/docs · Frontend: http://localhost:5173

The `ollama` service starts empty — pull the model once it's up:
`docker compose exec ollama ollama pull qwen2.5:7b`

### Option 2: Manual setup

#### Prerequisites

- Python 3.11+
- Node.js 18+
- [Ollama](https://ollama.com) installed and running locally (default model: `qwen2.5:7b`)

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env           # edit SECRET_KEY at minimum
uvicorn main:app --reload --port 7000
```

API docs: http://localhost:7000/docs

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at: http://localhost:5173

## Core Flow

1. Register/login to get a JWT.
2. Upload a CV and job description (`POST /upload`).
3. Get predicted job titles and choose one (`GET/POST /predict/{session_id}`).
4. Generate and take the exam (`POST /exam/{session_id}/generate`, `POST /exam/{session_id}/submit`).
5. Evaluate answers and view score/feedback (`POST /evaluate/{session_id}`).
6. Get course recommendations (`GET /recommend/{session_id}`).
7. Browse past sessions (`GET /history`).

## Development

CI (`.github/workflows/ci.yml`) runs on every push/PR to `main`:

- **backend**: `pytest` (see [backend/README.md](backend/README.md#tests))
- **frontend**: `eslint` + `vite build` (see [frontend/README.md](frontend/README.md#scripts))

Run the same checks locally before pushing:

```bash
cd backend && pytest
cd frontend && npm run lint && npm run build
```
