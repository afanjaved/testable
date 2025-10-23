from fastapi import APIRouter
from ..schemas.test import TestCreate
from ..services.test_service import create_test_service

router = APIRouter()

@router.post("/test/")
async def create_test(test: TestCreate):
    return create_test_service(test)
