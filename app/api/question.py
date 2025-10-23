from fastapi import APIRouter
from ..schemas.question import QuestionCreate
from ..services.question_service import create_question_service

router = APIRouter()

@router.post("/question/")
async def create_question(question: QuestionCreate):
    return create_question_service(question)
