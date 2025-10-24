from sqlalchemy import Column, String, Text, Integer, Numeric, Boolean, ForeignKey, TIMESTAMP, LargeBinary
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from .database import Base


class Applicant(Base):
    __tablename__ = "applicants"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(Text, nullable=False, unique=True, index=True)
    full_name = Column(Text, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    storage_url = Column(Text)
    file_name = Column(Text)
    file_mime = Column(Text)
    resume_text = Column(Text)
    parsed_json = Column(JSONB)
    version = Column(Integer, default=1)
    uploaded_at = Column(TIMESTAMP(timezone=True))
    
    # Relationships
    questions = relationship("Question", back_populates="applicant")
    answers = relationship("Answer", back_populates="applicant")
    tests = relationship("Test", back_populates="applicant")
    scores = relationship("Score", back_populates="applicant")


class Admin(Base):
    __tablename__ = "admins"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(Text, nullable=False, unique=True, index=True)
    hashed_password = Column(Text, nullable=False)
    role = Column(Text, nullable=False, default="admin")
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    
    # Relationships
    job_roles = relationship("JobRole", back_populates="creator")


class JobRole(Base):
    __tablename__ = "job_roles"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    created_by = Column(UUID(as_uuid=True), ForeignKey("admins.id"), nullable=False)
    meta_data = Column(JSONB)  # Renamed from 'metadata' to avoid SQLAlchemy reserved word
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    
    # Relationships
    creator = relationship("Admin", back_populates="job_roles")
    questions = relationship("Question", back_populates="job_role")
    tests = relationship("Test", back_populates="job_role")


class Question(Base):
    __tablename__ = "questions"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey("applicants.id"), nullable=False)
    job_role_id = Column(UUID(as_uuid=True), ForeignKey("job_roles.id"), nullable=False)
    question_text = Column(Text, nullable=False)
    question_type = Column(Text, nullable=False)  # "multiple_choice", "coding", "written"
    weight = Column(Numeric, default=1.0)
    meta_data = Column(JSONB)  # Renamed from 'metadata' to avoid SQLAlchemy reserved word
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    
    # Relationships
    applicant = relationship("Applicant", back_populates="questions")
    job_role = relationship("JobRole", back_populates="questions")
    options = relationship("QuestionOption", back_populates="question", cascade="all, delete-orphan")
    answers = relationship("Answer", back_populates="question")


class QuestionOption(Base):
    __tablename__ = "question_options"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False)
    option_text = Column(Text, nullable=False)
    option_order = Column(Integer, nullable=False)
    is_correct = Column(Boolean, default=False)
    meta_data = Column(JSONB)  # Renamed from 'metadata' to avoid SQLAlchemy reserved word
    
    # Relationships
    question = relationship("Question", back_populates="options")


class Answer(Base):
    __tablename__ = "answers"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey("applicants.id"), nullable=False)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False)
    answer_text = Column(Text)  # For written answers or selected option text
    selected_option_id = Column(UUID(as_uuid=True), ForeignKey("question_options.id"))  # For MCQ
    is_correct = Column(Boolean)  # Auto-calculated for MCQ, LLM-evaluated for written
    points_earned = Column(Numeric, default=0.0)
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=True), onupdate=func.now())
    
    # Relationships
    applicant = relationship("Applicant", back_populates="answers")
    question = relationship("Question", back_populates="answers")
    selected_option = relationship("QuestionOption")


class Test(Base):
    __tablename__ = "tests"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey("applicants.id"), nullable=False)
    job_role_id = Column(UUID(as_uuid=True), ForeignKey("job_roles.id"), nullable=False)
    token = Column(Text, unique=True, nullable=False, index=True)
    token_hash = Column(LargeBinary)
    expires_at = Column(TIMESTAMP(timezone=True), nullable=False)
    status = Column(Text, default="pending")  # "pending", "in_progress", "completed", "expired"
    started_at = Column(TIMESTAMP(timezone=True))
    completed_at = Column(TIMESTAMP(timezone=True))
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    sent_at = Column(TIMESTAMP(timezone=True))
    
    # Relationships
    applicant = relationship("Applicant", back_populates="tests")
    job_role = relationship("JobRole", back_populates="tests")
    scores = relationship("Score", back_populates="test")


class Score(Base):
    __tablename__ = "scores"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey("applicants.id"), nullable=False)
    test_id = Column(UUID(as_uuid=True), ForeignKey("tests.id"))
    job_role_id = Column(UUID(as_uuid=True), ForeignKey("job_roles.id"), nullable=False)
    grader = Column(Text, nullable=False)  # "llm", "manual", "auto"
    total_score = Column(Numeric, nullable=False)
    max_score = Column(Numeric, nullable=False)  # Maximum possible score
    percentage = Column(Numeric)  # Score percentage
    breakdown = Column(JSONB)  # Detailed scoring breakdown
    llm_feedback = Column(Text)  # Overall feedback from LLM
    created_at = Column(TIMESTAMP(timezone=True), server_default=func.now())
    
    # Relationships
    applicant = relationship("Applicant", back_populates="scores")
    test = relationship("Test", back_populates="scores")
    job_role = relationship("JobRole")

