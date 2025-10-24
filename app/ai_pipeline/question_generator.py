from langchain_groq import ChatGroq
from langchain_core.tools import tool
from langchain_core.prompts import ChatPromptTemplate
from typing import List, Dict, Any
import os
import json


# Initialize Groq LLM
def get_llm():
    """Get Groq LLM instance"""
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise ValueError("GROQ_API_KEY not found in environment variables")
    
    return ChatGroq(
        temperature=0.7,
        model_name="llama-3.3-70b-versatile",  # Using Mixtral for better reasoning
        groq_api_key=api_key
    )


@tool
def generate_technical_questions(
    resume_text: str,
    job_title: str,
    job_description: str
) -> Dict[str, Any]:
    """
    Generate 15 technical questions based on resume, job title, and description.
    
    Args:
        resume_text: The candidate's resume text
        job_title: The job role title
        job_description: The job description and requirements
        
    Returns:
        Dictionary containing 15 questions (10 MCQ + 5 written)
    """
    
    llm = get_llm()
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are an expert technical interviewer. Generate exactly 15 coding/technical questions based on the candidate's resume and job requirements.

Requirements:
- 10 Multiple Choice Questions (MCQ) with 4 options each, mark the correct answer
- 5 Written/Coding Questions that require detailed answers
- Questions should test: technical skills, problem-solving, coding ability, and job-specific knowledge
- Difficulty: 5 easy, 7 medium, 3 hard
- Questions must be relevant to both the resume skills AND job requirements

Return ONLY a valid JSON object in this exact format:
{{
    "mcq_questions": [
        {{
            "question_text": "What is the time complexity of binary search?",
            "difficulty": "easy",
            "options": ["O(n)", "O(log n)", "O(n²)", "O(1)"],
            "correct_option_index": 1,
            "weight": 5
        }}
    ],
    "written_questions": [
        {{
            "question_text": "Write a function to reverse a linked list",
            "difficulty": "medium",
            "weight": 10
        }}
    ]
}}"""),
        ("user", """Generate 15 technical questions for this candidate:

Job Title: {job_title}

Job Description:
{job_description}

Candidate's Resume:
{resume_text}

Generate questions that match BOTH the job requirements AND the candidate's background.""")
    ])
    
    chain = prompt | llm
    
    response = chain.invoke({
        "job_title": job_title,
        "job_description": job_description,
        "resume_text": resume_text[:3000]  # Limit resume text to avoid token limits
    })
    
    # Parse the response
    try:
        # Extract JSON from response
        content = response.content
        # Remove markdown code blocks if present
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        elif "```" in content:
            content = content.split("```")[1].split("```")[0]
        
        questions_data = json.loads(content.strip())
        return questions_data
    except json.JSONDecodeError as e:
        print(f"Error parsing LLM response: {e}")
        print(f"Response content: {response.content}")
        raise ValueError(f"Failed to parse LLM response as JSON: {str(e)}")


def generate_questions_for_applicant(
    resume_text: str,
    job_title: str,
    job_description: str
) -> Dict[str, Any]:
    """
    Wrapper function to generate questions using the LangChain tool
    
    Args:
        resume_text: The candidate's resume text
        job_title: The job role title
        job_description: The job description
        
    Returns:
        Dictionary with MCQ and written questions
    """
    try:
        result = generate_technical_questions.invoke({
            "resume_text": resume_text,
            "job_title": job_title,
            "job_description": job_description
        })
        return result
    except Exception as e:
        print(f"Error generating questions: {e}")
        raise

