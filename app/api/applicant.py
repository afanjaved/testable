from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from ..dependencies import get_db
from ..schemas.applicant import ApplicantResponse
from ..services.applicant_service import (
    create_applicant_service,
    get_applicant_by_email,
    get_applicant_by_id,
    get_all_applicants,
    update_applicant_resume
)

router = APIRouter(prefix="/api/applicants", tags=["Applicants"])


@router.post("/", response_model=ApplicantResponse, status_code=201)
async def create_applicant(
    email: str = Form(...),
    full_name: str = Form(...),
    resume: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    """
    Create a new applicant with optional resume upload.
    
    - **email**: Applicant's email (required)
    - **full_name**: Applicant's full name (required)
    - **resume**: Resume file upload (optional) - PDF or text file
    """
    try:
        applicant = await create_applicant_service(
            db=db,
            email=email,
            full_name=full_name,
            resume_file=resume
        )
        return applicant
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating applicant: {str(e)}")


@router.get("/", response_model=List[ApplicantResponse])
def get_applicants(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Get all applicants with pagination.
    
    - **skip**: Number of records to skip (default: 0)
    - **limit**: Maximum number of records to return (default: 100)
    """
    applicants = get_all_applicants(db, skip=skip, limit=limit)
    return applicants


@router.get("/email/{email}", response_model=ApplicantResponse)
def get_applicant_by_email_endpoint(
    email: str,
    db: Session = Depends(get_db)
):
    """
    Get applicant by email address.
    """
    applicant = get_applicant_by_email(db, email=email)
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found")
    return applicant


@router.get("/{applicant_id}", response_model=ApplicantResponse)
def get_applicant_by_id_endpoint(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get applicant by ID.
    """
    applicant = get_applicant_by_id(db, applicant_id=applicant_id)
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found")
    return applicant


@router.put("/{applicant_id}/resume", response_model=ApplicantResponse)
async def update_resume(
    applicant_id: UUID,
    resume: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Update applicant's resume.
    
    - **applicant_id**: UUID of the applicant
    - **resume**: New resume file (PDF or text)
    """
    try:
        applicant = await update_applicant_resume(db, applicant_id, resume)
        return applicant
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating resume: {str(e)}")
