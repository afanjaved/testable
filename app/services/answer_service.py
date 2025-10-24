from sqlalchemy.orm import Session
from ..models import Answer, Question, QuestionOption, Applicant, Score
from ..ai_pipeline.answer_evaluator import evaluate_written_answers, format_questions_for_evaluation
from typing import List, Dict, Any
import uuid
from datetime import datetime


def submit_answers(
    db: Session,
    applicant_id: uuid.UUID,
    answers_data: List[Dict[str, Any]]
) -> List[Answer]:
    """
    Submit all answers for an applicant.
    Validates questions, calculates MCQ scores automatically.
    
    Args:
        db: Database session
        applicant_id: UUID of the applicant
        answers_data: List of dicts with keys:
            - question_id: UUID
            - answer_text: Optional[str] (for written)
            - selected_option_id: Optional[UUID] (for MCQ)
    
    Returns:
        List of created Answer objects
    """
    # Verify applicant exists
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise ValueError(f"Applicant with ID {applicant_id} not found")
    
    # Check if answers already submitted
    existing_answers = db.query(Answer).filter(Answer.applicant_id == applicant_id).first()
    if existing_answers:
        raise ValueError("Answers already submitted for this applicant. Delete existing answers first.")
    
    # Get all questions for this applicant
    questions = db.query(Question).filter(Question.applicant_id == applicant_id).all()
    if not questions:
        raise ValueError("No questions found for this applicant")
    
    question_map = {str(q.id): q for q in questions}
    
    # Validate all question IDs
    for ans_data in answers_data:
        if str(ans_data['question_id']) not in question_map:
            raise ValueError(f"Question {ans_data['question_id']} does not belong to this applicant")
    
    created_answers = []
    
    # Process each answer
    for ans_data in answers_data:
        question = question_map[str(ans_data['question_id'])]
        
        answer = Answer(
            applicant_id=applicant_id,
            question_id=ans_data['question_id'],
            answer_text=ans_data.get('answer_text'),
            selected_option_id=ans_data.get('selected_option_id')
        )
        
        # Auto-score MCQ questions
        if question.question_type == "multiple_choice":
            if ans_data.get('selected_option_id'):
                selected_option = db.query(QuestionOption).filter(
                    QuestionOption.id == ans_data['selected_option_id']
                ).first()
                
                if selected_option and selected_option.is_correct:
                    answer.is_correct = True
                    answer.points_earned = float(question.weight)
                else:
                    answer.is_correct = False
                    answer.points_earned = 0.0
            else:
                answer.is_correct = False
                answer.points_earned = 0.0
        else:
            # Written questions will be evaluated by LLM later
            answer.points_earned = 0.0
        
        db.add(answer)
        created_answers.append(answer)
    
    db.commit()
    
    # Refresh all answers
    for ans in created_answers:
        db.refresh(ans)
    
    print(f"✅ Submitted {len(created_answers)} answers for applicant {applicant.email}")
    return created_answers


def evaluate_and_score(
    db: Session,
    applicant_id: uuid.UUID
) -> Score:
    """
    Evaluate written answers using LLM and calculate total score.
    
    Args:
        db: Database session
        applicant_id: UUID of the applicant
    
    Returns:
        Created Score object
    """
    # Get applicant
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise ValueError(f"Applicant with ID {applicant_id} not found")
    
    # Get all answers
    answers = db.query(Answer).filter(Answer.applicant_id == applicant_id).all()
    if not answers:
        raise ValueError("No answers found for this applicant")
    
    # Check if already scored
    existing_score = db.query(Score).filter(Score.applicant_id == applicant_id).first()
    if existing_score:
        raise ValueError("Applicant already scored. Delete existing score first.")
    
    # Separate MCQ and written answers
    mcq_answers = []
    written_answers = []
    
    for answer in answers:
        question = db.query(Question).filter(Question.id == answer.question_id).first()
        if question.question_type == "multiple_choice":
            mcq_answers.append((answer, question))
        else:
            written_answers.append((answer, question))
    
    # Calculate MCQ score (already done during submission)
    mcq_score = sum(float(ans.points_earned) for ans, _ in mcq_answers)
    mcq_max = sum(float(q.weight) for _, q in mcq_answers)
    
    print(f"📊 MCQ Score: {mcq_score}/{mcq_max}")
    
    # Evaluate written answers using LLM
    written_score = 0.0
    written_max = 0.0
    written_breakdown = []
    
    if written_answers:
        # Prepare data for LLM evaluation
        questions_for_eval = []
        for answer, question in written_answers:
            questions_for_eval.append({
                'question_id': str(question.id),
                'question_text': question.question_text,
                'question_type': question.question_type,
                'weight': float(question.weight),
                'correct_answer': question.meta_data.get('correct_answer', '') if question.meta_data else '',
                'candidate_answer': answer.answer_text or ''
            })
            written_max += float(question.weight)
        
        # Format and send to LLM
        formatted_input = format_questions_for_evaluation(questions_for_eval)
        print("🤖 Evaluating written answers with AI...")
        
        try:
            print(f"📝 Sending {len(questions_for_eval)} written questions to LLM...")
            eval_result = evaluate_written_answers(formatted_input)
            print(f"🤖 LLM returned: {eval_result}")
            print(f"🤖 Evaluations count: {len(eval_result.get('evaluations', []))}")
            
            # Update answer scores based on LLM evaluation
            for evaluation in eval_result['evaluations']:
                question_id = uuid.UUID(evaluation['question_id'])
                answer_tuple = next(((a, q) for a, q in written_answers if q.id == question_id), None)
                
                if answer_tuple:
                    answer, question = answer_tuple
                    answer.is_correct = evaluation['is_correct']
                    answer.points_earned = evaluation['points_earned']
                    written_score += evaluation['points_earned']
                    
                    written_breakdown.append({
                        'question_id': evaluation['question_id'],
                        'points_earned': evaluation['points_earned'],
                        'max_points': evaluation['max_points'],
                        'correctness': evaluation['correctness_score'],
                        'quality': evaluation['quality_score'],
                        'efficiency': evaluation['efficiency_score'],
                        'edge_cases': evaluation['edge_cases_score'],
                        'feedback': evaluation['feedback']
                    })
            
            overall_feedback = eval_result.get('overall_feedback', '')
            
        except Exception as e:
            print(f"❌ Error evaluating written answers: {e}")
            overall_feedback = f"Error during evaluation: {str(e)}"
    else:
        overall_feedback = "No written questions to evaluate."
    
    print(f"📊 Written Score: {written_score}/{written_max}")
    
    # Calculate total score
    total_score = mcq_score + written_score
    max_score = mcq_max + written_max
    percentage = (total_score / max_score * 100) if max_score > 0 else 0
    
    # Get job_role_id from questions
    first_question = db.query(Question).filter(Question.applicant_id == applicant_id).first()
    job_role_id = first_question.job_role_id if first_question else None
    
    if not job_role_id:
        raise ValueError("Could not determine job role for scoring")
    
    # Create score record
    score = Score(
        applicant_id=applicant_id,
        job_role_id=job_role_id,
        grader="llm",
        total_score=total_score,
        max_score=max_score,
        percentage=percentage,
        breakdown={
            'mcq_score': mcq_score,
            'mcq_max': mcq_max,
            'written_score': written_score,
            'written_max': written_max,
            'written_details': written_breakdown
        },
        llm_feedback=overall_feedback
    )
    
    db.add(score)
    db.commit()
    db.refresh(score)
    
    print(f"✅ Final Score: {total_score}/{max_score} ({percentage:.2f}%)")
    return score


def get_answers_by_applicant(
    db: Session,
    applicant_id: uuid.UUID
) -> List[Answer]:
    """Get all answers for a specific applicant"""
    return db.query(Answer).filter(Answer.applicant_id == applicant_id).all()


def get_score_by_applicant(
    db: Session,
    applicant_id: uuid.UUID
) -> Score:
    """Get score for a specific applicant"""
    return db.query(Score).filter(Score.applicant_id == applicant_id).first()


def delete_answers_by_applicant(
    db: Session,
    applicant_id: uuid.UUID
) -> int:
    """Delete all answers for an applicant"""
    answers = get_answers_by_applicant(db, applicant_id)
    count = len(answers)
    
    for answer in answers:
        db.delete(answer)
    
    db.commit()
    return count

