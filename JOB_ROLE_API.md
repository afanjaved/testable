# Job Role API Endpoints

## Complete CRUD Operations for Job Roles

### Base URL
All endpoints are prefixed with: `/api/job-roles`

---

## 📝 Create Job Role

**Endpoint:** `POST /api/job-roles/`

**Request Body:**
```json
{
  "title": "Senior Python Developer",
  "description": "We are looking for an experienced Python developer with 5+ years of experience in Django/FastAPI.",
  "created_by": "admin-uuid-here"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/job-roles/" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Senior Python Developer",
    "description": "5+ years experience required",
    "created_by": "your-admin-uuid"
  }'
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Senior Python Developer",
  "description": "5+ years experience required",
  "created_by": "admin-uuid",
  "meta_data": null,
  "created_at": "2025-10-22T01:00:00Z"
}
```

---

## 📋 Get All Job Roles

**Endpoint:** `GET /api/job-roles/`

**Query Parameters:**
- `skip` (optional): Number of records to skip (default: 0)
- `limit` (optional): Max records to return (default: 100, max: 1000)

**cURL Example:**
```bash
curl "http://localhost:8000/api/job-roles/?skip=0&limit=10"
```

**Response:**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Senior Python Developer",
    "description": "5+ years experience required",
    "created_by": "admin-uuid",
    "meta_data": null,
    "created_at": "2025-10-22T01:00:00Z"
  }
]
```

---

## 🔍 Get Job Role by ID

**Endpoint:** `GET /api/job-roles/{job_role_id}`

**cURL Example:**
```bash
curl "http://localhost:8000/api/job-roles/550e8400-e29b-41d4-a716-446655440000"
```

---

## 🔎 Search Job Roles

**Endpoint:** `GET /api/job-roles/search`

**Query Parameters:**
- `q` (required): Search query string

**cURL Example:**
```bash
curl "http://localhost:8000/api/job-roles/search?q=python"
```

**Response:**
Returns all job roles where title or description contains "python"

---

## 👤 Get Job Roles by Admin

**Endpoint:** `GET /api/job-roles/admin/{admin_id}`

**cURL Example:**
```bash
curl "http://localhost:8000/api/job-roles/admin/admin-uuid-here"
```

**Response:**
Returns all job roles created by the specific admin

---

## ✏️ Update Job Role

**Endpoint:** `PUT /api/job-roles/{job_role_id}`

**Request Body:**
```json
{
  "title": "Lead Python Developer",
  "description": "Updated description with new requirements"
}
```

**cURL Example:**
```bash
curl -X PUT "http://localhost:8000/api/job-roles/550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Lead Python Developer",
    "description": "Updated description"
  }'
```

**Note:** All fields are optional in update

---

## 🗑️ Delete Job Role

**Endpoint:** `DELETE /api/job-roles/{job_role_id}`

**cURL Example:**
```bash
curl -X DELETE "http://localhost:8000/api/job-roles/550e8400-e29b-41d4-a716-446655440000"
```

**Response:** 204 No Content (success)

---

## 🎯 Quick Test Flow

1. **Get your admin UUID:**
```sql
SELECT id FROM admins WHERE email = 'admin@testable.com';
```

2. **Create a job role:**
```bash
curl -X POST "http://localhost:8000/api/job-roles/" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Full Stack Developer",
    "description": "React + Node.js experience required",
    "created_by": "your-admin-uuid"
  }'
```

3. **List all job roles:**
```bash
curl "http://localhost:8000/api/job-roles/"
```

4. **Search for jobs:**
```bash
curl "http://localhost:8000/api/job-roles/search?q=developer"
```

---

## 📊 Response Codes

- `200` - Success (GET, PUT)
- `201` - Created (POST)
- `204` - No Content (DELETE success)
- `400` - Bad Request (validation error)
- `404` - Not Found
- `500` - Server Error

