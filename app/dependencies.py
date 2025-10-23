from sqlalchemy.orm import Session
from .database import SessionLocal


def get_db():
    """
    Dependency function to get database session.
    Usage in endpoints:
    
    @app.get("/users")
    def get_users(db: Session = Depends(get_db)):
        users = db.query(User).all()
        return users
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

