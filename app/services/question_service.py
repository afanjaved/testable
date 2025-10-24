from sqlalchemy.orm import Session
from ..models import Question, QuestionOption, Applicant, JobRole
from ..ai_pipeline.question_generator import generate_questions_for_applicant
from typing import List
import uuid


def generate_and_store_questions(
    db: Session,
    applicant_id: uuid.UUID,
    job_role_id: uuid.UUID
) -> List[Question]:
    """
    Generate questions using AI and store them in database
    Questions are applicant-specific based on their resume.
    
    Args:
        db: Database session
        applicant_id: UUID of the applicant
        job_role_id: UUID of the job role
        
    Returns:
        List of created Question objects
    """
    # Check if questions already exist for this applicant
    existing_questions = db.query(Question).filter(Question.applicant_id == applicant_id).first()
    if existing_questions:
        raise ValueError(f"Questions already generated for this applicant. Delete existing questions first.")
    
    # Get applicant and resume text
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise ValueError("Applicant not found")
    
    if not applicant.resume_text:
        raise ValueError("Applicant has no resume text. Please upload a resume first.")
    
    # Get job role details
    job_role = db.query(JobRole).filter(JobRole.id == job_role_id).first()
    if not job_role:
        raise ValueError("Job role not found")
    
    # Generate questions using AI
    print(f"Generating questions for {applicant.full_name} applying for {job_role.title}...")
    questions_data = generate_questions_for_applicant(
        resume_text=applicant.resume_text,
        job_title=job_role.title,
        job_description=job_role.description
    )
    
    created_questions = []
    
    # Store MCQ questions
    for idx, mcq in enumerate(questions_data.get("mcq_questions", [])):
        question = Question(
            applicant_id=applicant_id,
            job_role_id=job_role_id,
            question_text=mcq["question_text"],
            question_type="multiple_choice",
            weight=mcq.get("weight", 5),
            meta_data={
                "difficulty": mcq.get("difficulty", "medium"),
                "correct_option_index": mcq["correct_option_index"]
            }
        )
        db.add(question)
        db.flush()  # Get the question ID
        
        # Add options
        for option_idx, option_text in enumerate(mcq["options"]):
            option = QuestionOption(
                question_id=question.id,
                option_text=option_text,
                option_order=option_idx,
                is_correct=(option_idx == mcq["correct_option_index"])
            )
            db.add(option)
        
        created_questions.append(question)
    
    # Store written/coding questions
    for written in questions_data.get("written_questions", []):
        question = Question(
            applicant_id=applicant_id,
            job_role_id=job_role_id,
            question_text=written["question_text"],
            question_type="written",
            weight=written.get("weight", 10),
            meta_data={
                "difficulty": written.get("difficulty", "medium")
            }
        )
        db.add(question)
        created_questions.append(question)
    
    db.commit()
    
    # Refresh all questions to get relationships
    for q in created_questions:
        db.refresh(q)
    
    print(f"✅ Created {len(created_questions)} questions successfully!")
    return created_questions


def get_questions_by_applicant(
    db: Session,
    applicant_id: uuid.UUID
) -> List[Question]:
    """Get all questions for a specific applicant (exactly 15 questions)"""
    return db.query(Question).filter(Question.applicant_id == applicant_id).all()


def get_question_by_id(
    db: Session,
    question_id: uuid.UUID
) -> Question:
    """Get a specific question by ID"""
    return db.query(Question).filter(Question.id == question_id).first()


def delete_questions_by_applicant(
    db: Session,
    applicant_id: uuid.UUID
) -> int:
    """Delete all questions for an applicant"""
    questions = get_questions_by_applicant(db, applicant_id)
    count = len(questions)
    
    for question in questions:
        db.delete(question)
    
    db.commit()
    return count
