# CareerMatch AI - Deployment Guide

This guide provides complete instructions for deploying CareerMatch AI without Docker to production environments:
- **Frontend**: Next.js App Router deployed on **Vercel**
- **Backend**: FastAPI web service deployed on **Render** (or Railway)
- **Database**: PostgreSQL hosted on **Neon PostgreSQL** (Cloud)
- **LLM Engine**: Google Gemini 1.5 Flash API

---

## 1. Cloud Database Setup (Neon PostgreSQL)

1. Create a free account at [Neon.tech](https://neon.tech).
2. Create a new project named `careermatch-db`.
3. Copy the PostgreSQL connection string from the Neon dashboard:
   ```text
   postgresql://careermatch_owner:password@ep-cool-name-123456.us-east-2.aws.neon.tech/careermatch?sslmode=require
   ```
4. Save this URL for your backend configuration as `DATABASE_URL`.

---

## 2. Backend Deployment (Render)

1. Sign in to [Render.com](https://render.com).
2. Click **New +** -> **Blueprint** or **Web Service**.
3. Connect your Git repository containing `backend/`.
4. Select `render.yaml` or configure manually:
   - **Environment**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
5. Configure Environment Variables in Render:
   - `DATABASE_URL`: Your Neon PostgreSQL connection string.
   - `JWT_SECRET`: A secure 32+ character random string.
   - `GEMINI_API_KEY`: Your Google Gemini API Key from Google AI Studio.
   - `FRONTEND_URL`: Your Vercel frontend URL (e.g. `https://careermatch-ai.vercel.app`).
6. Deploy the Web Service. Once active, note your backend URL (e.g. `https://careermatch-api.onrender.com`).

---

## 3. Frontend Deployment (Vercel)

1. Sign in to [Vercel.com](https://vercel.com).
2. Click **Add New** -> **Project**.
3. Import your Git repository and select the `frontend/` directory as the Root Directory.
4. Configure Build Settings:
   - **Framework Preset**: Next.js
   - **Build Command**: `npm run build`
5. Environment Variables:
   - `NEXT_PUBLIC_API_URL`: Your live Render backend API URL + `/api` (e.g., `https://careermatch-api.onrender.com/api`).
6. Click **Deploy**.

---

## 4. Verification & Health Inspection

- **Backend Health Endpoint**: `https://careermatch-api.onrender.com/health`
- **Backend OpenAPI Docs**: `https://careermatch-api.onrender.com/docs`
- **Frontend App**: `https://careermatch-ai.vercel.app`
