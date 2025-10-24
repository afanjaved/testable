# Test Module API Documentation

## Overview
Complete test evaluation system with AI-powered scoring using LangChain + Groq.

---

## 📋 Workflow

```
1. Generate Questions → POST /api/questions/generate
2. Applicant Submits Answers → POST /api/test/submit-answers
3. AI Evaluates & Scores → POST /api/test/evaluate/{applicant_id}
4. Admin Views Results → GET /api/test/score/{applicant_id}
5. View Leaderboard → GET /api/test/leaderboard/job-role/{job_role_id}
```

---

## 🔥 API Endpoints

### 1. Submit Answers
**POST** `/api/test/submit-answers`

Submit all 15 answers at once.

**Request Body:**
```json
{
  "applicant_id": "uuid-here",
  "answers": [
    {
      "question_id": "question-uuid-1",
      "selected_option_id": "option-uuid"  // For MCQ
    },
    {
      "question_id": "question-uuid-2",
      "answer_text": "def solution():\n    return 42"  // For written
    }
  ]
}
```

**Response:** `201 Created`
```json
[
  {
    "id": "answer-uuid",
    "applicant_id": "applicant-uuid",
    "question_id": "question-uuid",
    "answer_text": null,
    "selected_option_id": "option-uuid",
    "is_correct": true,
    "points_earned": 5.0,
    "created_at": "2025-10-23T..."
  }
]
```

**Notes:**
- MCQ answers are auto-scored immediately
- Written answers get 0 points until evaluation
- Cannot submit twice (delete first if needed)

---

### 2. Evaluate Test (AI Scoring)
**POST** `/api/test/evaluate/{applicant_id}`

Uses LLM to evaluate written answers and calculate final score.

**Response:** `200 OK`
```json
{
  "id": "score-uuid",
  "applicant_id": "applicant-uuid",
  "test_id": null,
  "job_role_id": "job-role-uuid",
  "grader": "llm",
  "total_score": 85.5,
  "max_score": 123.0,
  "percentage": 69.51,
  "breakdown": {
    "mcq_score": 45.0,
    "mcq_max": 63.0,
    "written_score": 40.5,
    "written_max": 60.0,
    "written_details": [
      {
        "question_id": "uuid",
        "points_earned": 12.5,
        "max_points": 15.0,
        "correctness": 35.0,
        "quality": 20.0,
        "efficiency": 15.0,
        "edge_cases": 10.0,
        "feedback": "Good solution but missing edge cases..."
      }
    ]
  },
  "llm_feedback": "Overall strong performance. Shows good understanding...",
  "created_at": "2025-10-23T..."
}
```

**Scoring Criteria:**
- **MCQ (10 questions)**: Auto-scored, 0 or full points
- **Written (5 questions)**: AI-evaluated on:
  - Correctness: 40%
  - Code Quality: 25%
  - Efficiency: 20%
  - Edge Cases: 15%

---

### 3. Get Answers
**GET** `/api/test/answers/{applicant_id}`

View all submitted answers for an applicant.

**Response:** `200 OK`
```json
[
  {
    "id": "answer-uuid",
    "applicant_id": "applicant-uuid",
    "question_id": "question-uuid",
    "answer_text": "My answer text",
    "selected_option_id": null,
    "is_correct": true,
    "points_earned": 12.5,
    "created_at": "2025-10-23T..."
  }
]
```

---

### 4. Get Score
**GET** `/api/test/score/{applicant_id}`

Get evaluation results for an applicant.

**Response:** Same as evaluation response (shown above)

---

### 5. Delete Answers
**DELETE** `/api/test/answers/{applicant_id}`

Delete all answers for an applicant (allows re-submission).

**Response:** `200 OK`
```json
{
  "message": "Deleted 15 answers for applicant uuid",
  "count": 15
}
```

---

### 6. Get Scores by Job Role (Admin)
**GET** `/api/test/scores/job-role/{job_role_id}`

Get all scores for a specific job role.

**Response:** `200 OK`
```json
[
  {
    "id": "score-uuid",
    "applicant_id": "applicant-uuid",
    "total_score": 95.0,
    "max_score": 123.0,
    "percentage": 77.24,
    "llm_feedback": "...",
    "created_at": "2025-10-23T..."
  }
]
```

---

### 7. Get Leaderboard (Admin)
**GET** `/api/test/leaderboard/job-role/{job_role_id}?limit=10`

Get top candidates for a job role.

**Query Parameters:**
- `limit` (optional): Number of top candidates (default: 10)

**Response:** `200 OK`
```json
{
  "job_role_id": "job-role-uuid",
  "total_candidates": 5,
  "leaderboard": [
    {
      "rank": 1,
      "applicant_id": "applicant-uuid",
      "applicant_name": "John Doe",
      "applicant_email": "john@example.com",
      "total_score": 105.5,
      "max_score": 123.0,
      "percentage": 85.77,
      "evaluated_at": "2025-10-23T..."
    }
  ]
}
```

---

## 🎯 Complete Example Flow

```bash
# 1. Create applicant with resume
curl -X POST "http://localhost:8000/api/applicants/" \
  -F "email=john@example.com" \
  -F "full_name=John Doe" \
  -F "resume=@resume.pdf"

# Response: {"id": "applicant-uuid", ...}

# 2. Generate questions
curl -X POST "http://localhost:8000/api/questions/generate" \
  -H "Content-Type: application/json" \
  -d '{
    "applicant_id": "applicant-uuid",
    "job_role_id": "job-role-uuid"
  }'

# Response: {"message": "Generated 15 questions", ...}

# 3. Get questions (for the test UI)
curl "http://localhost:8000/api/questions/applicant/applicant-uuid"

# Response: [{"id": "q1", "question_text": "...", "options": [...]}, ...]

# 4. Submit answers
curl -X POST "http://localhost:8000/api/test/submit-answers" \
  -H "Content-Type: application/json" \
  -d '{
    "applicant_id": "applicant-uuid",
    "answers": [
      {"question_id": "q1", "selected_option_id": "opt1"},
      {"question_id": "q2", "answer_text": "My solution code"},
      ...
    ]
  }'

# Response: 201 Created with answers

# 5. Evaluate with AI
curl -X POST "http://localhost:8000/api/test/evaluate/applicant-uuid"

# Response: Full score with breakdown and feedback

# 6. View score
curl "http://localhost:8000/api/test/score/applicant-uuid"

# 7. Admin views leaderboard
curl "http://localhost:8000/api/test/leaderboard/job-role/job-role-uuid?limit=10"
```

---

## 🗄️ Database Models

### Answer Model
```python
- id: UUID
- applicant_id: UUID (FK)
- question_id: UUID (FK)
- answer_text: Text (for written)
- selected_option_id: UUID (for MCQ)
- is_correct: Boolean
- points_earned: Numeric
- created_at: Timestamp
- updated_at: Timestamp
```

### Score Model (Enhanced)
```python
- id: UUID
- applicant_id: UUID (FK)
- test_id: UUID (FK, optional)
- job_role_id: UUID (FK)
- grader: Text ('llm', 'manual', 'auto')
- total_score: Numeric
- max_score: Numeric
- percentage: Numeric
- breakdown: JSONB (detailed scoring)
- llm_feedback: Text
- created_at: Timestamp
```

---

## 🤖 AI Evaluation

### LangChain Pipeline
- **Location**: `app/ai_pipeline/answer_evaluator.py`
- **Model**: Groq `llama-3.3-70b-versatile`
- **Temperature**: 0.3 (for consistent grading)

### Evaluation Criteria
1. **Correctness (40%)**: Does it solve the problem?
2. **Code Quality (25%)**: Clean, readable, maintainable
3. **Efficiency (20%)**: Time/space complexity
4. **Edge Cases (15%)**: Handles corner cases

### How it Works
1. Formats questions + correct answers + candidate answers
2. Sends to Groq LLM with scoring criteria
3. LLM returns structured JSON with scores + feedback
4. Updates Answer records with points
5. Creates Score record with total + breakdown

---

## ✅ Validations

- ✅ Cannot submit answers twice (must delete first)
- ✅ Cannot evaluate twice (must delete score first)
- ✅ Answers validated against applicant's questions
- ✅ MCQ auto-scored on submission
- ✅ Written answers require evaluation

---

## 🚀 Ready to Use!

All APIs are documented at: **http://localhost:8000/docs**

Run the server:
```bash
docker compose up --build
```

You're all set bro! 🔥

