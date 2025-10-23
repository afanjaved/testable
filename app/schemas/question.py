from pydantic import BaseModel

class QuestionCreate(BaseModel):
    question_text: str
    options: str
    correct_answer: str
