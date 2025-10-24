from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from uuid import UUID


class QuestionOptionResponse(BaseModel):
    id: UUID
    option_text: str
    option_order: int
    # Don't expose is_correct in API response!
    
    class Config:
        from_attributes = True


class QuestionResponse(BaseModel):
    id: UUID
    applicant_id: UUID
    job_role_id: UUID
    question_text: str
    question_type: str  # "multiple_choice", "written", "coding"
    weight: float
    meta_data: Optional[dict] = None
    created_at: datetime
    options: Optional[List[QuestionOptionResponse]] = None
    
    class Config:
        from_attributes = True


class GenerateQuestionsRequest(BaseModel):
    applicant_id: UUID
    job_role_id: UUID


class GenerateQuestionsResponse(BaseModel):
    message: str
    total_questions: int
    mcq_count: int
    written_count: int
    questions: List[QuestionResponse]