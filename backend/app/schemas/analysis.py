from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from typing import Optional, List, Dict, Any

class AnalysisCreate(BaseModel):
    resume_id: int
    job_id: int

class RecommendationItem(BaseModel):
    title: str
    explanation: str
    why_it_matters: str
    suggested_improvement: str
    priority: str = "Medium"  # High, Medium, Low

class AnalysisResultDetail(BaseModel):
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    partial_skills: List[str] = Field(default_factory=list)
    experience_match: Dict[str, Any] = Field(default_factory=dict)
    education_match: Dict[str, Any] = Field(default_factory=dict)
    ats_analysis: Dict[str, Any] = Field(default_factory=dict)
    project_match: Dict[str, Any] = Field(default_factory=dict)
    recommendations: List[RecommendationItem] = Field(default_factory=list)
    score_label: str = "Moderate"
    disclaimer: str = "This score is an AI-generated compatibility estimate and does not represent an employer's actual ATS score or guarantee employment."

class AnalysisResponse(BaseModel):
    id: int
    resume_id: int
    job_id: int
    overall_score: float
    skill_score: float
    experience_score: float
    education_score: float
    ats_score: float
    project_score: float
    result_json: AnalysisResultDetail
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
