from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class JobRoleCreate(BaseModel):
    title: str
    description: str
    created_by: UUID  # Admin ID


class JobRoleUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


class JobRoleResponse(BaseModel):
    id: UUID
    title: str
    description: str
    created_by: UUID
    meta_data: Optional[dict] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


class JobRoleWithCreator(BaseModel):
    id: UUID
    title: str
    description: str
    created_by: UUID
    creator_email: str
    meta_data: Optional[dict] = None
    created_at: datetime
    
    class Config:
        from_attributes = True
