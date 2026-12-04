"""
schemas.py — Pydantic models for CIN OCR API responses.
"""
from pydantic import BaseModel, Field
from typing import Optional, List


class FieldConfidence(BaseModel):
    field: str
    label: str
    value: str
    confidence: float = Field(ge=0.0, le=1.0)


class CinOcrResponse(BaseModel):
    identityNumber: Optional[str] = None
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    dateOfBirth: Optional[str] = None   # ISO format: YYYY-MM-DD
    nationality: Optional[str] = "Tunisienne"
    address: Optional[str] = None
    overallConfidence: float = 0.0
    fieldConfidences: List[FieldConfidence] = []
    processingTimeMs: int = 0
