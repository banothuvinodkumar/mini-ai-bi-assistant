from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.application import Application, ApplicationStatus
from app.schemas.application import ApplicationCreate, ApplicationUpdate, ApplicationResponse

router = APIRouter()

@router.post("/", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    app_in: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new job application tracking item.
    """
    new_app = Application(
        user_id=current_user.id,
        company=app_in.company,
        title=app_in.title,
        status=app_in.status or ApplicationStatus.SAVED,
        job_id=app_in.job_id,
        resume_id=app_in.resume_id,
        applied_date=app_in.applied_date,
        salary_range=app_in.salary_range,
        job_url=app_in.job_url,
        notes=app_in.notes
    )

    db.add(new_app)
    db.commit()
    db.refresh(new_app)
    return new_app

@router.get("/", response_model=List[ApplicationResponse])
def list_applications(
    status_filter: Optional[ApplicationStatus] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List user applications with optional stage status filtering.
    """
    query = db.query(Application).filter(Application.user_id == current_user.id)
    if status_filter:
        query = query.filter(Application.status == status_filter)
    
    return query.order_by(Application.created_at.desc()).all()

@router.get("/{id}", response_model=ApplicationResponse)
def get_application(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a specific application details.
    """
    app_item = db.query(Application).filter(Application.id == id, Application.user_id == current_user.id).first()
    if not app_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found."
        )
    return app_item

@router.put("/{id}", response_model=ApplicationResponse)
def update_application(
    id: int,
    app_in: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update application fields (stage status, notes, dates, salary, etc.).
    """
    app_item = db.query(Application).filter(Application.id == id, Application.user_id == current_user.id).first()
    if not app_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found."
        )

    update_data = app_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(app_item, field, value)

    db.commit()
    db.refresh(app_item)
    return app_item

@router.delete("/{id}")
def delete_application(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete an application tracking item.
    """
    app_item = db.query(Application).filter(Application.id == id, Application.user_id == current_user.id).first()
    if not app_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found."
        )

    db.delete(app_item)
    db.commit()
    return {"message": "Application deleted successfully."}
