# CareerMatch AI - System Architecture

## Overview
CareerMatch AI is an Intelligent Resume & Job Matching Agent built as a **Modular Monolith**.

## Tech Stack
- **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion, TanStack Query, Lucide Icons)
- **Backend**: FastAPI (Python 3.11+, SQLAlchemy, Alembic, Pydantic, Uvicorn)
- **Database**: PostgreSQL (Neon in production / Local PostgreSQL)
- **GenAI & RAG**: Google Gemini API, LangChain, LangGraph, PyMuPDF, ChromaDB

## LangGraph Multi-Node Matching Agent Architecture

The matching engine uses a compiled LangGraph `StateGraph` containing 12 evaluation nodes:

```mermaid
graph TD
    A[Load Resume] --> B[Parse Job]
    B --> C[Extract Requirements]
    C --> D[Retrieve Vector Chunks]
    D --> E[Skill Matcher]
    E --> F[Experience Matcher]
    F --> G[Education Matcher]
    G --> H[Project Matcher]
    H --> I[ATS Analyzer]
    I --> J[Recommendation Generator]
    J --> K[Score Calculator]
    K --> L[Validator Node]
    L --> END
```

### Weighted Score Precision Formula

$$\text{final\_score} = \text{skill} \times 0.40 + \text{experience} \times 0.25 + \text{ats} \times 0.15 + \text{education} \times 0.10 + \text{project} \times 0.10$$

---

## Deployment Target
- Frontend → Vercel
- Backend → Render / Railway
- Database → Neon (PostgreSQL)
- LLM Provider → Google Gemini API

> **Note**: Docker and Docker Compose are explicitly NOT used or required.
