from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.resume import Resume
from app.schemas.resume import ResumeResponse
from app.services.pdf_service import validate_pdf_file, extract_text_from_pdf
from app.services.llm_service import extract_structured_resume_profile
from app.rag.rag_service import index_resume_document, delete_resume_vector_chunks, retrieve_relevant_chunks

router = APIRouter(prefix="/resumes", tags=["Resumes"])

@router.post("/upload", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Upload and process a PDF resume. Validates file, extracts text with PyMuPDF,
    parses structured profile, indexes RAG vector chunks, and persists to database.
    """
    contents = await file.read()
    validate_pdf_file(file.filename or "resume.pdf", contents)

    # PyMuPDF text extraction
    raw_text, pages, is_scanned = extract_text_from_pdf(contents)

    if not raw_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract text from PDF. The document might be empty or image-only."
        )

    # Structured extraction
    profile = extract_structured_resume_profile(raw_text)
    parsed_profile_dict = profile.model_dump()

    # Save to database
    resume = Resume(
        user_id=current_user.id,
        filename=file.filename or "resume.pdf",
        parsed_profile=parsed_profile_dict,
        raw_text=raw_text,
        page_count=len(pages)
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    # RAG Vector Store chunk indexing
    index_resume_document(
        resume_id=resume.id,
        user_id=current_user.id,
        raw_text=raw_text,
        page_count=len(pages)
    )

    return resume

@router.get("", response_model=List[ResumeResponse])
def list_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all resumes belonging to the authenticated user.
    """
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.created_at.desc()).all()
    return resumes

@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific resume by ID with resource ownership validation.
    """
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found."
        )

    if resume.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this resume."
        )

    return resume

@router.post("/{resume_id}/search")
def search_resume_sections(
    resume_id: int,
    query: str = Query(..., min_length=1),
    top_k: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> List[Dict[str, Any]]:
    """
    Perform RAG similarity search over sections of an uploaded resume.
    """
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found."
        )

    if resume.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to search this resume."
        )

    chunks = retrieve_relevant_chunks(
        user_id=current_user.id,
        resume_id=resume_id,
        query=query,
        top_k=top_k
    )
    return chunks

@router.delete("/{resume_id}", status_code=status.HTTP_200_OK)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a resume by ID with resource ownership validation and RAG vector store cleanup.
    """
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found."
        )

    if resume.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this resume."
        )

    # Delete RAG vector chunks
    delete_resume_vector_chunks(resume_id=resume_id)

    # Delete DB row
    db.delete(resume)
    db.commit()
    return {"message": "Resume successfully deleted."}
