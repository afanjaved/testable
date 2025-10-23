from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from uuid import UUID


class ApplicantCreate(BaseModel):
    email: EmailStr
    full_name: str


class ApplicantResponse(BaseModel):
    id: UUID
    email: str
    full_name: str
    created_at: datetime
    storage_url: Optional[str] = None
    file_name: Optional[str] = None
    file_mime: Optional[str] = None
    resume_text: Optional[str] = None
    version: int
    uploaded_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class ApplicantWithResumeCreate(BaseModel):
    email: EmailStr
    full_name: str
    # File will be uploaded separately via multipart/form-data
