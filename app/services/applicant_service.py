from sqlalchemy.orm import Session
from fastapi import UploadFile
from ..models import Applicant
from ..schemas.applicant import ApplicantCreate
import os
import uuid
from datetime import datetime
import PyPDF2
import io


UPLOAD_DIR = "resumes"  # Directory to store resumes


def ensure_upload_dir():
    """Create upload directory if it doesn't exist"""
    if not os.path.exists(UPLOAD_DIR):
        os.makedirs(UPLOAD_DIR)


def extract_text_from_pdf(file_content: bytes) -> str:
    """Extract text from PDF file"""
    try:
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_content))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text.strip()
    except Exception as e:
        print(f"Error extracting PDF text: {e}")
        return ""


def extract_text_from_file(file_content: bytes, mime_type: str) -> str:
    """Extract text based on file type"""
    if mime_type == "application/pdf":
        return extract_text_from_pdf(file_content)
    elif mime_type.startswith("text/"):
        return file_content.decode('utf-8', errors='ignore')
    else:
        return ""


async def create_applicant_service(
    db: Session,
    email: str,
    full_name: str,
    resume_file: UploadFile = None
) -> Applicant:
    """
    Create a new applicant with optional resume upload
    """
    # Check if applicant already exists
    existing = db.query(Applicant).filter(Applicant.email == email).first()
    if existing:
        raise ValueError(f"Applicant with email {email} already exists")
    
    # Create applicant object
    applicant = Applicant(
        email=email,
        full_name=full_name,
        version=1
    )
    
    # Handle resume upload if provided
    if resume_file:
        ensure_upload_dir()
        
        # Generate unique filename
        file_extension = os.path.splitext(resume_file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        # Read file content
        file_content = await resume_file.read()
        
        # Save file to disk
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        # Extract text from resume
        resume_text = extract_text_from_file(file_content, resume_file.content_type)
        
        # Update applicant with file info
        applicant.storage_url = file_path
        applicant.file_name = resume_file.filename
        applicant.file_mime = resume_file.content_type
        applicant.resume_text = resume_text
        applicant.uploaded_at = datetime.utcnow()
    
    # Save to database
    db.add(applicant)
    db.commit()
    db.refresh(applicant)
    
    return applicant


def get_applicant_by_email(db: Session, email: str) -> Applicant:
    """Get applicant by email"""
    return db.query(Applicant).filter(Applicant.email == email).first()


def get_applicant_by_id(db: Session, applicant_id: uuid.UUID) -> Applicant:
    """Get applicant by ID"""
    return db.query(Applicant).filter(Applicant.id == applicant_id).first()


def get_all_applicants(db: Session, skip: int = 0, limit: int = 100):
    """Get all applicants with pagination"""
    return db.query(Applicant).offset(skip).limit(limit).all()


async def update_applicant_resume(
    db: Session,
    applicant_id: uuid.UUID,
    resume_file: UploadFile
) -> Applicant:
    """Update applicant's resume"""
    applicant = get_applicant_by_id(db, applicant_id)
    if not applicant:
        raise ValueError("Applicant not found")
    
    ensure_upload_dir()
    
    # Generate unique filename
    file_extension = os.path.splitext(resume_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    # Read and save file
    file_content = await resume_file.read()
    with open(file_path, "wb") as f:
        f.write(file_content)
    
    # Extract text
    resume_text = extract_text_from_file(file_content, resume_file.content_type)
    
    # Delete old file if exists
    if applicant.storage_url and os.path.exists(applicant.storage_url):
        os.remove(applicant.storage_url)
    
    # Update applicant
    applicant.storage_url = file_path
    applicant.file_name = resume_file.filename
    applicant.file_mime = resume_file.content_type
    applicant.resume_text = resume_text
    applicant.version += 1
    applicant.uploaded_at = datetime.utcnow()
    
    db.commit()
    db.refresh(applicant)
    
    return applicant
