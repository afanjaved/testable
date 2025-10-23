"""
Script to create all database tables.
Run this once to initialize your database.

Usage:
    python create_tables.py
"""

from app.database import engine
from app.models import Base

def create_tables():
    """Create all tables in the database"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ All tables created successfully!")

if __name__ == "__main__":
    create_tables()

