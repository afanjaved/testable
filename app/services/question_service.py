from app.schemas.question import QuestionCreate

def create_question_service(question: QuestionCreate):
    return {"message": "Question created successfully", "question": question.dict()}
