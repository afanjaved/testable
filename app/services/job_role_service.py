from app.schemas.job_role import JobRoleCreate

def create_job_role_service(role: JobRoleCreate):
    return {"message": "Job role created successfully", "role": role.dict()}
