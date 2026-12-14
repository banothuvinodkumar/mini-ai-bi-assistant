from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional, List

class ExperienceItem(BaseModel):
    company: str = ""
    role: str = ""
    dates: str = ""
    description: str = ""
    technologies: List[str] = Field(default_factory=list)

class EducationItem(BaseModel):
    institution: str = ""
    degree: str = ""
    field: str = ""
    dates: str = ""

class ProjectItem(BaseModel):
    name: str = ""
    description: str = ""
    technologies: List[str] = Field(default_factory=list)

class ResumeProfile(BaseModel):
    name: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    summary: str = ""
    skills: List[str] = Field(default_factory=list)
    experience: List[ExperienceItem] = Field(default_factory=list)
    education: List[EducationItem] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)

class ResumeResponse(BaseModel):
    id: int
    user_id: int
    filename: str
    parsed_profile: ResumeProfile
    raw_text: str = ""
    page_count: int = 1
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
