"""
AI Integration Hook Endpoints.

This router intentionally does NOT run any AI model itself.
When you configure your AI service later, it can:
1) Poll pending assessments via GET /api/ai/pending-assessments
2) Submit computed WHO Z-scores and ML risk results via POST /api/ai/assessments/{assessment_code}/result
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.dependencies import verify_admin_or_ai_service_key
from app.models import Assessment
from app.schemas import AIRiskPredictionInput
from app.services.ai_service import ai_service
from app.services.serializers import serialize_assessment, serialize_prediction

router = APIRouter(prefix="/api/ai", tags=["AI Integration Hook"])


@router.get("/status")
def get_ai_status(db: Session = Depends(get_db)):
    return ai_service.get_status(db)


@router.get("/pending-assessments")
def list_pending_ai_assessments(
    _auth=Depends(verify_admin_or_ai_service_key),
    db: Session = Depends(get_db),
):
    items = (
        db.query(Assessment)
        .options(joinedload(Assessment.child), joinedload(Assessment.prediction))
        .filter(Assessment.ai_status == "pending_ai")
        .order_by(Assessment.created_at.asc())
        .all()
    )
    return {"items": [serialize_assessment(a) for a in items]}


@router.post("/assessments/{assessment_code}/result")
def submit_ai_prediction_result(
    assessment_code: str,
    payload: AIRiskPredictionInput,
    _auth=Depends(verify_admin_or_ai_service_key),
    db: Session = Depends(get_db),
):
    assessment = (
        db.query(Assessment)
        .options(joinedload(Assessment.child))
        .filter(Assessment.assessment_code == assessment_code)
        .first()
    )
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found.",
        )

    prediction = ai_service.apply_prediction_result(db, assessment, payload)
    db.refresh(assessment)
    return {
        "message": "AI prediction saved to MySQL.",
        "assessment": serialize_assessment(assessment),
        "prediction": serialize_prediction(prediction),
    }
