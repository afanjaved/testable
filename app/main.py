from fastapi import FastAPI
from .api import applicant, job_role, question, test
from .database import engine
from .models import Base

# Create all database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Testable API",
    description="Job Application and Testing Platform",
    version="1.0.0"
)

app.include_router(applicant.router)
app.include_router(job_role.router)
app.include_router(question.router)
app.include_router(test.router)

@app.get("/")
def read_root():
    return {
        "message": "Welcome to Testable API",
        "version": "1.0.0",
        "docs": "/docs"
    }