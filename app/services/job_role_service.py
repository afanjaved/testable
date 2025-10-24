from sqlalchemy.orm import Session
from ..models import JobRole, Admin
from ..schemas.job_role import JobRoleCreate, JobRoleUpdate
from typing import List, Optional
import uuid


def create_job_role_service(
    db: Session,
    title: str,
    description: str,
    created_by: uuid.UUID
) -> JobRole:
    """
    Create a new job role
    """
    # Verify admin exists
    admin = db.query(Admin).filter(Admin.id == created_by).first()
    if not admin:
        raise ValueError(f"Admin with ID {created_by} not found")
    
    # Create job role
    job_role = JobRole(
        title=title,
        description=description,
        created_by=created_by
    )
    
    db.add(job_role)
    db.commit()
    db.refresh(job_role)
    
    return job_role


def get_job_role_by_id(db: Session, job_role_id: uuid.UUID) -> Optional[JobRole]:
    """Get job role by ID"""
    return db.query(JobRole).filter(JobRole.id == job_role_id).first()


def get_all_job_roles(db: Session, skip: int = 0, limit: int = 100) -> List[JobRole]:
    """Get all job roles with pagination"""
    return db.query(JobRole).offset(skip).limit(limit).all()


def get_job_roles_by_admin(db: Session, admin_id: uuid.UUID) -> List[JobRole]:
    """Get all job roles created by a specific admin"""
    return db.query(JobRole).filter(JobRole.created_by == admin_id).all()


def update_job_role(
    db: Session,
    job_role_id: uuid.UUID,
    update_data: JobRoleUpdate
) -> Optional[JobRole]:
    """Update job role"""
    job_role = get_job_role_by_id(db, job_role_id)
    if not job_role:
        return None
    
    # Update fields
    if update_data.title is not None:
        job_role.title = update_data.title
    if update_data.description is not None:
        job_role.description = update_data.description
    
    db.commit()
    db.refresh(job_role)
    
    return job_role


def delete_job_role(db: Session, job_role_id: uuid.UUID) -> bool:
    """Delete job role"""
    job_role = get_job_role_by_id(db, job_role_id)
    if not job_role:
        return False
    
    db.delete(job_role)
    db.commit()
    
    return True


def search_job_roles(db: Session, query: str) -> List[JobRole]:
    """Search job roles by title or description"""
    search_term = f"%{query}%"
    return db.query(JobRole).filter(
        (JobRole.title.ilike(search_term)) | 
        (JobRole.description.ilike(search_term))
    ).all()
