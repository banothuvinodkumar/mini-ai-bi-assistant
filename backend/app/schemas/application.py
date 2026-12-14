from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
from app.models.application import ApplicationStatus

class ApplicationCreate(BaseModel):
    company: str
    title: str
    status: Optional[ApplicationStatus] = ApplicationStatus.SAVED
    job_id: Optional[int] = None
    resume_id: Optional[int] = None
    applied_date: Optional[str] = None
    salary_range: Optional[str] = None
    job_url: Optional[str] = None
    notes: Optional[str] = None

class ApplicationUpdate(BaseModel):
    company: Optional[str] = None
    title: Optional[str] = None
    status: Optional[ApplicationStatus] = None
    job_id: Optional[int] = None
    resume_id: Optional[int] = None
    applied_date: Optional[str] = None
    salary_range: Optional[str] = None
    job_url: Optional[str] = None
    notes: Optional[str] = None

class ApplicationResponse(BaseModel):
    id: int
    user_id: int
    job_id: Optional[int] = None
    resume_id: Optional[int] = None
    company: str
    title: str
    status: ApplicationStatus
    applied_date: Optional[str] = None
    salary_range: Optional[str] = None
    job_url: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
