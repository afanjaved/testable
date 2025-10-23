from pydantic import BaseModel

class JobRoleCreate(BaseModel):
    title: str
    description: str
