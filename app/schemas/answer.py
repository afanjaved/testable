from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from uuid import UUID


class AnswerSubmit(BaseModel):
    """Schema for submitting a single answer"""
    question_id: UUID
    answer_text: Optional[str] = None  # For written questions
    selected_option_id: Optional[UUID] = None  # For MCQ


class AnswerBulkSubmit(BaseModel):
    """Schema for submitting all answers at once"""
    applicant_id: UUID
    answers: List[AnswerSubmit]


class AnswerResponse(BaseModel):
    """Schema for answer response"""
    id: UUID
    applicant_id: UUID
    question_id: UUID
    answer_text: Optional[str] = None
    selected_option_id: Optional[UUID] = None
    is_correct: Optional[bool] = None
    points_earned: float
    created_at: datetime
    
    class Config:
        from_attributes = True


class ScoreResponse(BaseModel):
    """Schema for score response"""
    id: UUID
    applicant_id: UUID
    test_id: Optional[UUID] = None
    job_role_id: UUID
    grader: str
    total_score: float
    max_score: float
    percentage: float
    breakdown: Optional[dict] = None
    llm_feedback: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

