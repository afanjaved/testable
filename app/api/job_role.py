from fastapi import APIRouter
from ..schemas.job_role import JobRoleCreate
from ..services.job_role_service import create_job_role_service

router = APIRouter()

@router.post("/job_role/")
async def create_job_role(role: JobRoleCreate):
    return create_job_role_service(role)
