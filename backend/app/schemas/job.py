from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional, List

class JobCreate(BaseModel):
    title: str
    company: str
    description: str
    location: Optional[str] = "Remote"
    job_url: Optional[str] = None

class JobRequirements(BaseModel):
    required_skills: List[str] = Field(default_factory=list)
    preferred_skills: List[str] = Field(default_factory=list)
    responsibilities: List[str] = Field(default_factory=list)
    experience_requirements: str = ""
    education_requirements: str = ""
    keywords: List[str] = Field(default_factory=list)
    domain_knowledge: List[str] = Field(default_factory=list)
    tools_technologies: List[str] = Field(default_factory=list)

class JobResponse(BaseModel):
    id: int
    user_id: int
    title: str
    company: str
    description: str
    location: Optional[str] = "Remote"
    job_url: Optional[str] = None
    parsed_requirements: JobRequirements
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
