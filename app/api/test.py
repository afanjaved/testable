from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from ..database import SessionLocal
from ..schemas.answer import (
    AnswerBulkSubmit,
    AnswerResponse,
    ScoreResponse
)
from ..services.answer_service import (
    submit_answers,
    evaluate_and_score,
    get_answers_by_applicant,
    get_score_by_applicant,
    delete_answers_by_applicant
)

router = APIRouter(prefix="/api/test", tags=["Test & Evaluation"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/submit-answers", response_model=List[AnswerResponse], status_code=201)
def submit_test_answers(
    data: AnswerBulkSubmit,
    db: Session = Depends(get_db)
):
    """
    Submit all answers for an applicant's test.
    
    - **applicant_id**: UUID of the applicant
    - **answers**: List of answers with question_id and answer data
    
    Multiple Choice Questions:
    - Provide `selected_option_id`
    - Score is calculated automatically
    
    Written Questions:
    - Provide `answer_text`
    - Score will be calculated during evaluation
    
    **Note**: This endpoint only stores answers. Call `/evaluate` to score written answers.
    """
    try:
        # Convert Pydantic models to dicts
        answers_list = [
            {
                'question_id': ans.question_id,
                'answer_text': ans.answer_text,
                'selected_option_id': ans.selected_option_id
            }
            for ans in data.answers
        ]
        
        answers = submit_answers(
            db=db,
            applicant_id=data.applicant_id,
            answers_data=answers_list
        )
        return answers
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error submitting answers: {str(e)}")


@router.post("/evaluate/{applicant_id}", response_model=ScoreResponse)
def evaluate_test(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Evaluate written answers using AI and calculate final score.
    
    - **applicant_id**: UUID of the applicant
    
    This endpoint:
    1. Uses LLM to evaluate written/coding questions
    2. Combines with MCQ scores (already calculated)
    3. Generates detailed feedback
    4. Stores final score in database
    
    **Scoring Criteria:**
    - Multiple Choice: Auto-scored (correct = full points, wrong = 0)
    - Written Questions: AI-evaluated based on:
      - Correctness (40%)
      - Code Quality (25%)
      - Efficiency (20%)
      - Edge Cases (15%)
    
    **Note**: Answers must be submitted first using `/submit-answers`
    """
    try:
        score = evaluate_and_score(db=db, applicant_id=applicant_id)
        return score
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error evaluating test: {str(e)}")


@router.get("/answers/{applicant_id}", response_model=List[AnswerResponse])
def get_applicant_answers(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all submitted answers for an applicant.
    
    - **applicant_id**: UUID of the applicant
    
    Returns all answers with their scores (if evaluated).
    """
    answers = get_answers_by_applicant(db=db, applicant_id=applicant_id)
    if not answers:
        raise HTTPException(status_code=404, detail="No answers found for this applicant")
    return answers


@router.get("/score/{applicant_id}", response_model=ScoreResponse)
def get_applicant_score(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get the evaluation score for an applicant.
    
    - **applicant_id**: UUID of the applicant
    
    Returns:
    - Total score and percentage
    - Breakdown of MCQ vs Written scores
    - Detailed feedback from AI evaluator
    - Individual question evaluations
    """
    score = get_score_by_applicant(db=db, applicant_id=applicant_id)
    if not score:
        raise HTTPException(status_code=404, detail="No score found for this applicant. Run evaluation first.")
    return score


@router.delete("/answers/{applicant_id}")
def delete_applicant_answers(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Delete all answers for an applicant.
    
    - **applicant_id**: UUID of the applicant
    
    Useful for allowing re-submission or resetting a test.
    """
    try:
        count = delete_answers_by_applicant(db=db, applicant_id=applicant_id)
        return {
            "message": f"Deleted {count} answers for applicant {applicant_id}",
            "count": count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting answers: {str(e)}")


@router.delete("/score/{applicant_id}")
def delete_applicant_score(
    applicant_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Delete the score for an applicant.
    
    - **applicant_id**: UUID of the applicant
    
    Useful for re-evaluating a test or resetting scores.
    """
    from ..models import Score
    
    try:
        score = db.query(Score).filter(Score.applicant_id == applicant_id).first()
        
        if not score:
            raise HTTPException(status_code=404, detail="No score found for this applicant")
        
        db.delete(score)
        db.commit()
        
        return {
            "message": f"Deleted score for applicant {applicant_id}",
            "score_id": str(score.id)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting score: {str(e)}")


@router.get("/scores/job-role/{job_role_id}", response_model=List[ScoreResponse])
def get_scores_by_job_role(
    job_role_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all scores for a specific job role (Admin view).
    
    - **job_role_id**: UUID of the job role
    
    Returns all applicant scores for this job role, sorted by score descending.
    Useful for admins to view all candidates for a position.
    """
    from ..models import Score
    
    scores = db.query(Score).filter(
        Score.job_role_id == job_role_id
    ).order_by(Score.percentage.desc()).all()
    
    if not scores:
        raise HTTPException(status_code=404, detail="No scores found for this job role")
    
    return scores


@router.get("/leaderboard/job-role/{job_role_id}")
def get_job_role_leaderboard(
    job_role_id: UUID,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """
    Get leaderboard for a job role (Admin view).
    
    - **job_role_id**: UUID of the job role
    - **limit**: Number of top candidates to return (default: 10)
    
    Returns top candidates with their scores, sorted by percentage.
    Format: Rank 1 = Top performer, Rank 2 = Second best, etc.
    """
    from ..models import Score, Applicant, JobRole
    
    # Get job role info
    job_role = db.query(JobRole).filter(JobRole.id == job_role_id).first()
    if not job_role:
        raise HTTPException(status_code=404, detail="Job role not found")
    
    # Get all scores for this job role, ordered by percentage (highest first)
    scores = db.query(Score, Applicant).join(
        Applicant, Score.applicant_id == Applicant.id
    ).filter(
        Score.job_role_id == job_role_id
    ).order_by(Score.percentage.desc()).limit(limit).all()
    
    if not scores:
        raise HTTPException(status_code=404, detail="No scores found for this job role")
    
    # Build leaderboard with detailed ranking
    leaderboard = []
    for idx, (score, applicant) in enumerate(scores):
        # Calculate rank (1-based indexing)
        rank = idx + 1
        
        # Determine performance level
        percentage = float(score.percentage)
        if percentage >= 90:
            performance_level = "Excellent"
            badge_color = "green"
        elif percentage >= 80:
            performance_level = "Very Good"
            badge_color = "blue"
        elif percentage >= 70:
            performance_level = "Good"
            badge_color = "yellow"
        elif percentage >= 60:
            performance_level = "Average"
            badge_color = "orange"
        else:
            performance_level = "Below Average"
            badge_color = "red"
        
        leaderboard.append({
            "rank": rank,
            "applicant_name": applicant.full_name,
            "applicant_email": applicant.email,
            "total_score": float(score.total_score),
            "max_score": float(score.max_score),
            "percentage": round(percentage, 2)
        })
    
    return {
        "job_role_id": str(job_role_id),
        "job_role_title": job_role.title,
        "total_candidates": len(leaderboard),
        "leaderboard": leaderboard
    }
