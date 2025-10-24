from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import os

# Load GROQ_API_KEY from environment
GROQ_API_KEY = os.getenv("GROQ_API_KEY")


class WrittenAnswerEvaluation(BaseModel):
    """Evaluation result for a single written answer"""
    question_id: str = Field(description="UUID of the question")
    is_correct: bool = Field(description="Whether the answer is correct")
    points_earned: float = Field(description="Points earned (0 to max_points)")
    max_points: float = Field(description="Maximum possible points for this question")
    correctness_score: float = Field(description="Correctness percentage (0-40)")
    quality_score: float = Field(description="Code quality percentage (0-25)")
    efficiency_score: float = Field(description="Efficiency percentage (0-20)")
    edge_cases_score: float = Field(description="Edge cases handling percentage (0-15)")
    feedback: str = Field(description="Detailed feedback for the candidate")


class EvaluationResult(BaseModel):
    """Complete evaluation result for all written answers"""
    evaluations: List[WrittenAnswerEvaluation] = Field(description="List of individual evaluations")
    overall_feedback: str = Field(description="Overall feedback for the candidate")


def get_groq_llm(api_key: str):
    """Initialize and return Groq LLM."""
    return ChatGroq(
        temperature=0.3,  # Lower temperature for more consistent grading
        model_name="llama-3.3-70b-versatile",
        groq_api_key=api_key
    )


@tool
def evaluate_written_answers(questions_and_answers: str) -> Dict[str, Any]:
    """
    Evaluates written/coding answers using AI.
    
    Takes a formatted string containing questions with their correct answers
    and the candidate's actual answers, then evaluates each based on:
    - Correctness (40%): Does it solve the problem?
    - Code Quality (25%): Clean, readable, maintainable
    - Efficiency (20%): Time/space complexity
    - Edge Cases (15%): Handles corner cases
    
    Returns detailed evaluation with points and feedback for each answer.
    """
    if not GROQ_API_KEY:
        raise ValueError("GROQ_API_KEY not found in environment variables.")

    llm = get_groq_llm(GROQ_API_KEY)
    parser = JsonOutputParser(pydantic_object=EvaluationResult)

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", """You are an expert technical interviewer and code evaluator. Your task is to evaluate written/coding answers from job candidates.

**SCORING CRITERIA:**

For each written answer, evaluate based on these criteria:
1. **Correctness (40%)**: Does the answer solve the problem correctly?
   - Award 0-40 points based on how well it solves the problem
   - Full marks if completely correct, partial for partially correct solutions

2. **Code Quality (25%)**: Is the code/answer clean, readable, and maintainable?
   - Award 0-25 points based on code structure, naming, comments
   - Consider readability and best practices

3. **Efficiency (20%)**: Is the solution efficient?
   - Award 0-20 points based on time and space complexity
   - Consider algorithmic efficiency

4. **Edge Cases (15%)**: Does it handle edge cases?
   - Award 0-15 points based on edge case handling
   - Consider null checks, boundary conditions, error handling

**TOTAL per question**: Sum of all criteria (0-100%), then convert to actual points based on question weight.

**IMPORTANT:**
- Be fair but strict in evaluation
- Provide constructive feedback
- If answer is blank/missing, award 0 points
- For coding questions, evaluate the logic even if syntax isn't perfect
- Compare candidate's answer with the expected correct answer provided

Format the output as JSON with evaluation for each question.
{format_instructions}
"""),
            ("human", "{questions_and_answers}")
        ]
    ).partial(format_instructions=parser.get_format_instructions())

    chain = prompt | llm | parser

    try:
        response = chain.invoke({"questions_and_answers": questions_and_answers})
        return response
    except Exception as e:
        print(f"Error evaluating answers: {e}")
        raise


def format_questions_for_evaluation(questions_data: List[Dict[str, Any]]) -> str:
    """
    Format questions and answers for LLM evaluation.
    
    Args:
        questions_data: List of dicts with keys:
            - question_id: UUID
            - question_text: str
            - question_type: str
            - weight: float (max points)
            - correct_answer: str (from meta_data)
            - candidate_answer: str
    
    Returns:
        Formatted string for LLM evaluation
    """
    formatted = "# Written Questions Evaluation\n\n"
    
    for idx, q in enumerate(questions_data, 1):
        formatted += f"""
## Question {idx}
**Question ID**: {q['question_id']}
**Type**: {q['question_type']}
**Max Points**: {q['weight']}

**Question Text**:
{q['question_text']}

**Expected/Correct Answer**:
{q.get('correct_answer', 'No reference answer provided')}

**Candidate's Answer**:
{q.get('candidate_answer', '[No answer provided]')}

---
"""
    
    return formatted

