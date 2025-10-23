from app.schemas.test import TestCreate

def create_test_service(test: TestCreate):
    return {"message": "Test created successfully", "test": test.dict()}
