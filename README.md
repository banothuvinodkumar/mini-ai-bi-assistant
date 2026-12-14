# CareerMatch AI — Intelligent Resume & Job Matching Agent

CareerMatch AI is a full-stack GenAI SaaS application designed to help job seekers upload resumes, analyze compatibility against job descriptions, identify skill gaps, perform ATS-style analysis, generate evidence-based recommendations, answer career questions using RAG, and track job applications.

---

## Live Deployments

- **Frontend (Vercel)**: [https://careermatch-mu.vercel.app](https://careermatch-mu.vercel.app)
- **Backend API (Render)**: [https://careermatch-api-vz8f.onrender.com](https://careermatch-api-vz8f.onrender.com)
  - **Health Check**: [https://careermatch-api-vz8f.onrender.com/health](https://careermatch-api-vz8f.onrender.com/health)
  - **API Docs (Swagger)**: [https://careermatch-api-vz8f.onrender.com/docs](https://careermatch-api-vz8f.onrender.com/docs)

---

## Current Status: Phase 11 — Security & Polish Completed

The application features complete end-to-end functionality across all core modules:
- **Authentication**: JWT token authorization, bcrypt password hashing, and user registration/login.
- **Resume Processing Pipeline**: PyMuPDF PDF parser, layout line preservation, and Gemini-assisted profile extractor.
- **RAG Engine**: Recursive character text chunking with ChromaDB vector store similarity search.
- **Job Management**: Target job posting parser and requirement extraction.
- **LangGraph Matching Agent**: 12-node evaluation graph calculating weighted compatibility scores ($W_{\text{skill}}=0.40, W_{\text{exp}}=0.25, W_{\text{ats}}=0.15, W_{\text{edu}}=0.10, W_{\text{proj}}=0.10$).
- **Flagship Analysis UI**: Score gauge, breakdown bars, RAG chunk citations, and official score disclaimer.
- **AI Career Assistant**: Conversational agent grounded in candidate resume chunks with SSE streaming and prompt starters.
- **Application Tracker**: Kanban stage board & table view for managing job applications across Saved, Applied, Interview, Offer, and Rejected stages.
- **Testing & Evaluation Dataset**: 27 unit, benchmark, and end-to-end integration tests.

---

## Technology Stack

### Frontend
- **Framework**: Next.js (App Router, React 19)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **Charts**: Recharts
- **State & Data**: TanStack React Query, React Hook Form, Zod

### Backend
- **Framework**: FastAPI
- **Language**: Python 3.11+ (Python 3.13 tested)
- **ORM**: SQLAlchemy
- **Migrations**: Alembic
- **PDF Extraction**: PyMuPDF (`fitz`)
- **GenAI / RAG**: LangChain, LangGraph, Google Gemini API, ChromaDB

---

## Architecture

CareerMatch AI is structured as a **Modular Monolith**:

```text
career-match-ai/
├── frontend/             # Next.js App Router Frontend
├── backend/              # FastAPI Backend (Python)
│   ├── app/
│   │   ├── api/          # Route handlers (auth, resumes, jobs, analysis, assistant, applications)
│   │   ├── core/         # Config, Database, Security
│   │   ├── models/       # SQLAlchemy ORM Models (User, Resume, Job, Analysis, Application)
│   │   ├── schemas/      # Pydantic Schemas
│   │   ├── services/     # Business logic & LLM extractors
│   │   ├── agents/       # LangGraph Matcher Agent Workflow
│   │   ├── rag/          # Vector Store & RAG pipeline
│   │   └── main.py       # Entry point
│   ├── scripts/          # Environment validation scripts
│   ├── tests/            # Pytest test suite (27 passing tests)
│   └── requirements.txt
├── docs/                 # Documentation & Architecture guides
├── .env.example          # Environment variable template
└── README.md
```

> **Deployment Target**:
> - Frontend → Vercel ([https://careermatch-mu.vercel.app](https://careermatch-mu.vercel.app))
> - Backend → Render ([https://careermatch-api-vz8f.onrender.com](https://careermatch-api-vz8f.onrender.com))
> - Database → Neon PostgreSQL
> - LLM Provider → Google Gemini API
>
> **Docker is NOT required for this project.**

---

## Local Development Instructions

### 1. Backend Setup

```bash
cd backend
python -m venv .venv

# On Windows:
.venv\Scripts\activate

# Install dependencies:
pip install -r requirements.txt

# Environment Validation:
python scripts/validate_env.py

# Run Pytest Suite (27 tests):
pytest

# Run backend development server:
uvicorn app.main:app --reload --port 8000
```

Verify backend health check at: [http://localhost:8000/health](http://localhost:8000/health)

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run lint
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
