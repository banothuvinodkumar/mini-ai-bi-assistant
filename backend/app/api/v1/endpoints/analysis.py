from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.resume import Resume
from app.models.job import Job
from app.models.analysis import Analysis
from app.schemas.analysis import AnalysisCreate, AnalysisResponse
from app.agents.matcher_graph import run_matching_pipeline

router = APIRouter(prefix="/analysis", tags=["Analysis"])

@router.post("", response_model=AnalysisResponse, status_code=status.HTTP_201_CREATED)
def create_analysis(
    req: AnalysisCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Triggers LangGraph matching agent workflow for a given resume and target job.
    Executes multi-node evaluation graph and saves results to database.
    """
    resume = db.query(Resume).filter(Resume.id == req.resume_id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found."
        )

    if resume.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to analyze this resume."
        )

    job = db.query(Job).filter(Job.id == req.job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job description not found."
        )

    if job.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to analyze this job description."
        )

    # Execute LangGraph Matching Pipeline
    graph_state = run_matching_pipeline(
        user_id=current_user.id,
        resume_id=resume.id,
        resume_text=resume.raw_text,
        resume_profile=resume.parsed_profile,
        job_id=job.id,
        job_text=job.description,
        job_requirements=job.parsed_requirements
    )

    result_json = {
        "matched_skills": graph_state.get("matched_skills", []),
        "missing_skills": graph_state.get("missing_skills", []),
        "partial_skills": graph_state.get("partial_skills", []),
        "experience_match": graph_state.get("experience_match", {}),
        "education_match": graph_state.get("education_match", {}),
        "ats_analysis": graph_state.get("ats_analysis", {}),
        "project_match": graph_state.get("project_match", {}),
        "recommendations": graph_state.get("recommendations", []),
        "score_label": graph_state.get("score_label", "Moderate"),
        "disclaimer": "This score is an AI-generated compatibility estimate and does not represent an employer's actual ATS score or guarantee employment."
    }

    analysis = Analysis(
        resume_id=resume.id,
        job_id=job.id,
        overall_score=graph_state.get("final_score", 0.0),
        skill_score=graph_state.get("skill_score", 0.0),
        experience_score=graph_state.get("experience_score", 0.0),
        education_score=graph_state.get("education_score", 0.0),
        ats_score=graph_state.get("ats_score", 0.0),
        project_score=graph_state.get("project_score", 0.0),
        result_json=result_json
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return analysis

@router.get("", response_model=List[AnalysisResponse])
def list_analyses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all generated analyses belonging to the authenticated user.
    """
    analyses = (
        db.query(Analysis)
        .join(Resume, Analysis.resume_id == Resume.id)
        .filter(Resume.user_id == current_user.id)
        .order_by(Analysis.created_at.desc())
        .all()
    )
    return analyses

@router.get("/{analysis_id}", response_model=AnalysisResponse)
def get_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific analysis result by ID with resource ownership validation.
    """
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis result not found."
        )

    resume = db.query(Resume).filter(Resume.id == analysis.resume_id).first()
    if not resume or resume.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this analysis."
        )

    return analysis

@router.delete("/{analysis_id}", status_code=status.HTTP_200_OK)
def delete_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete an analysis result report by ID with user ownership check.
    """
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis result not found."
        )

    resume = db.query(Resume).filter(Resume.id == analysis.resume_id).first()
    if not resume or resume.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this analysis."
        )

    db.delete(analysis)
    db.commit()

    return {"message": "Analysis report deleted successfully."}
