from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from ..dependencies import get_db
from ..schemas.question import (
    GenerateQuestionsRequest,
    GenerateQuestionsResponse,
    QuestionResponse
)
from ..services.question_service import (
    generate_and_store_questions,
    get_questions_by_applicant,
    get_question_by_id,
    delete_questions_by_applicant
)

router = APIRouter(prefix="/api/questions", tags=["Questions"])


@router.post("/generate", response_model=GenerateQuestionsResponse)
def generate_questions(
    request: GenerateQuestionsRequest,
    db: Session = Depends(get_db)
):
    """
    Generate 15 AI-powered technical questions for an applicant.
    
    - **applicant_id**: UUID of the applicant (must have resume uploaded)
    - **job_role_id**: UUID of the job role
    
    This will:
    1. Extract resume text from applicant
    2. Get job role details
    3. Use AI (Groq + LangChain) to generate 15 questions
    4. Store questions and options in database
    5. Return the generated questions
    
    Questions breakdown:
    - 10 Multiple Choice Questions (MCQ) with 4 options each
    - 5 Written/Coding Questions
    """
    try:
        questions = generate_and_store_questions(
            db=db,
            applicant_id=request.applicant_id,
            job_role_id=request.job_role_id
        )
        
        # Count question types
        mcq_count = sum(1 for q in questions if q.question_type == "multiple_choice")
        written_count = len(questions) - mcq_count
        
        return GenerateQuestionsResponse(
            message="Questions generated successfully",
            total_questions=len(questions),
            mcq_count=mcq_count,
            written_count=written_count,
            questions=[QuestionResponse.from_orm(q) for q in questions]
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating questions: {str(e)}")


@router.get("/applicant/{applicant_id}", response_model=List[QuestionResponse])
def get_questions_for_applicant(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all questions for a specific applicant.
    
    - **applicant_id**: UUID of the applicant
    
    Returns list of questions generated for this applicant with their options (for MCQs).
    Note: Correct answers are NOT exposed in the response for security.
    """
    questions = get_questions_by_applicant(db, applicant_id=applicant_id)
    return [QuestionResponse.from_orm(q) for q in questions]


@router.get("/{question_id}", response_model=QuestionResponse)
def get_question(
    question_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get a specific question by ID.
    
    - **question_id**: UUID of the question
    """
    question = get_question_by_id(db, question_id=question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return QuestionResponse.from_orm(question)


@router.delete("/applicant/{applicant_id}")
def delete_questions_for_applicant(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Delete all questions for a specific applicant.
    
    - **applicant_id**: UUID of the applicant
    
    Useful for regenerating questions or cleaning up.
    """
    try:
        count = delete_questions_by_applicant(db, applicant_id=applicant_id)
        return {
            "message": f"Deleted {count} questions successfully",
            "deleted_count": count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting questions: {str(e)}")
