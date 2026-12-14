from fastapi import APIRouter
from app.api.v1.endpoints import auth, resumes, jobs, analysis, assistant, applications

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(resumes.router)
api_router.include_router(jobs.router)
api_router.include_router(analysis.router)
api_router.include_router(assistant.router, prefix="/assistant", tags=["assistant"])
api_router.include_router(applications.router, prefix="/applications", tags=["applications"])


