# Applicant API Usage Guide

## Setup

1. **Create `.env` file:**
```env
DATABASE_URL=postgresql://username:password@localhost:5432/testable_db
```

2. **Install dependencies:**
```bash
pip install -r requirements.txt
```

3. **Create database tables:**
```bash
python create_tables.py
```

4. **Run the server:**
```bash
fastapi dev app/main.py
```

## API Endpoints

### Create Applicant (with Resume Upload)

**Endpoint:** `POST /api/applicants/`

**Content-Type:** `multipart/form-data`

**Fields:**
- `email` (required): Applicant's email
- `full_name` (required): Applicant's full name
- `resume` (optional): Resume file (PDF or text)

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/applicants/" \
  -F "email=john@example.com" \
  -F "full_name=John Doe" \
  -F "resume=@/path/to/resume.pdf"
```

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "email": "john@example.com",
  "full_name": "John Doe",
  "created_at": "2025-10-21T12:00:00Z",
  "storage_url": "resumes/abc123.pdf",
  "file_name": "resume.pdf",
  "file_mime": "application/pdf",
  "resume_text": "Extracted text from resume...",
  "version": 1,
  "uploaded_at": "2025-10-21T12:00:00Z"
}
```

### Get All Applicants

**Endpoint:** `GET /api/applicants/`

**Query Parameters:**
- `skip` (optional): Number of records to skip (default: 0)
- `limit` (optional): Max records to return (default: 100)

**Example:**
```bash
curl "http://localhost:8000/api/applicants/?skip=0&limit=10"
```

### Get Applicant by Email

**Endpoint:** `GET /api/applicants/email/{email}`

**Example:**
```bash
curl "http://localhost:8000/api/applicants/email/john@example.com"
```

### Get Applicant by ID

**Endpoint:** `GET /api/applicants/{applicant_id}`

**Example:**
```bash
curl "http://localhost:8000/api/applicants/123e4567-e89b-12d3-a456-426614174000"
```

### Update Applicant Resume

**Endpoint:** `PUT /api/applicants/{applicant_id}/resume`

**Content-Type:** `multipart/form-data`

**Example:**
```bash
curl -X PUT "http://localhost:8000/api/applicants/123e4567-e89b-12d3-a456-426614174000/resume" \
  -F "resume=@/path/to/new-resume.pdf"
```

## Features

✅ **Email Validation**: Automatic email format validation  
✅ **File Upload**: Supports PDF and text files  
✅ **Text Extraction**: Automatically extracts text from PDFs  
✅ **Local Storage**: Resumes stored in `resumes/` folder  
✅ **Version Tracking**: Tracks resume versions  
✅ **UUID Primary Keys**: Uses UUIDs for all IDs  
✅ **Timestamps**: Automatic creation and upload timestamps  

## Resume Storage

- Resumes are stored locally in the `resumes/` folder
- Each file gets a unique UUID-based filename
- Original filename and MIME type are preserved in the database
- Text is automatically extracted and stored for analysis

## Testing with Swagger UI

Access interactive API docs at: `http://localhost:8000/docs`

You can test all endpoints directly from the browser!

