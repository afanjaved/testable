from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from ..dependencies import get_db
from ..schemas.job_role import JobRoleCreate, JobRoleUpdate, JobRoleResponse
from ..services.job_role_service import (
    create_job_role_service,
    get_job_role_by_id,
    get_all_job_roles,
    get_job_roles_by_admin,
    update_job_role,
    delete_job_role,
    search_job_roles
)

router = APIRouter(prefix="/api/job-roles", tags=["Job Roles"])


@router.post("/", response_model=JobRoleResponse, status_code=201)
def create_job_role(
    job_role: JobRoleCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new job role.
    
    - **title**: Job title (required)
    - **description**: Job description (required)
    - **created_by**: Admin UUID who is creating this role (required)
    """
    try:
        created_role = create_job_role_service(
            db=db,
            title=job_role.title,
            description=job_role.description,
            created_by=job_role.created_by
        )
        return created_role
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating job role: {str(e)}")


@router.get("/", response_model=List[JobRoleResponse])
def get_job_roles(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """
    Get all job roles with pagination.
    
    - **skip**: Number of records to skip (default: 0)
    - **limit**: Maximum number of records to return (default: 100, max: 1000)
    """
    job_roles = get_all_job_roles(db, skip=skip, limit=limit)
    return job_roles


@router.get("/search", response_model=List[JobRoleResponse])
def search_job_roles_endpoint(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db)
):
    """
    Search job roles by title or description.
    
    - **q**: Search query string
    """
    job_roles = search_job_roles(db, query=q)
    return job_roles


@router.get("/admin/{admin_id}", response_model=List[JobRoleResponse])
def get_job_roles_by_admin_endpoint(
    admin_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all job roles created by a specific admin.
    
    - **admin_id**: UUID of the admin
    """
    job_roles = get_job_roles_by_admin(db, admin_id=admin_id)
    return job_roles


@router.get("/{job_role_id}", response_model=JobRoleResponse)
def get_job_role(
    job_role_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get a specific job role by ID.
    
    - **job_role_id**: UUID of the job role
    """
    job_role = get_job_role_by_id(db, job_role_id=job_role_id)
    if not job_role:
        raise HTTPException(status_code=404, detail="Job role not found")
    return job_role


@router.put("/{job_role_id}", response_model=JobRoleResponse)
def update_job_role_endpoint(
    job_role_id: UUID,
    job_role_update: JobRoleUpdate,
    db: Session = Depends(get_db)
):
    """
    Update a job role.
    
    - **job_role_id**: UUID of the job role to update
    - **title**: New title (optional)
    - **description**: New description (optional)
    """
    job_role = update_job_role(db, job_role_id=job_role_id, update_data=job_role_update)
    if not job_role:
        raise HTTPException(status_code=404, detail="Job role not found")
    return job_role


@router.delete("/{job_role_id}", status_code=204)
def delete_job_role_endpoint(
    job_role_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Delete a job role.
    
    - **job_role_id**: UUID of the job role to delete
    """
    success = delete_job_role(db, job_role_id=job_role_id)
    if not success:
        raise HTTPException(status_code=404, detail="Job role not found")
    return None
