from pydantic import BaseModel

class TestCreate(BaseModel):
    applicant_id: int
    job_role_id: int
    score: int
