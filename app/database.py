from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# PostgreSQL connection string from environment variables
DATABASE_URL = os.getenv("URL_DATABASE")

# Example: postgresql://username:password@localhost:5432/mydatabase
engine = create_engine(DATABASE_URL, echo=True)  # echo=True to log queries

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
