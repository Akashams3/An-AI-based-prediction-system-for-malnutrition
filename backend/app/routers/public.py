from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import NutritionGuideline, PortalConfig, Specialist
from app.services.ai_service import ai_service
from app.services.serializers import serialize_guideline, serialize_specialist

router = APIRouter(prefix="/api", tags=["Public"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "disconnected"
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "error"

    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "appName": settings.APP_NAME,
        "database": db_status,
        "aiConfigured": ai_service.is_configured,
    }


@router.get("/public/config")
def get_public_config(db: Session = Depends(get_db)):
    rows = db.query(PortalConfig).all()
    config = {row.config_key: row.config_value for row in rows}
    return {
        "config": config,
        "aiConfigured": ai_service.is_configured,
    }


@router.get("/diet-guidelines")
def list_public_diet_guidelines(
    risk_level: str | None = Query(default=None),
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(NutritionGuideline).filter(NutritionGuideline.is_active == True)
    if risk_level and risk_level != "All":
        query = query.filter(
            NutritionGuideline.target_risk_level.in_(["All", risk_level])
        )
    if category and category != "All":
        query = query.filter(NutritionGuideline.category == category)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (NutritionGuideline.title.ilike(like))
            | (NutritionGuideline.summary.ilike(like))
            | (NutritionGuideline.indian_diet_examples.ilike(like))
        )

    items = query.order_by(NutritionGuideline.id.asc()).all()
    return {"items": [serialize_guideline(item) for item in items]}


@router.get("/specialists")
def list_public_specialists(
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Specialist).filter(Specialist.is_active == True)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (Specialist.name.ilike(like))
            | (Specialist.specialty.ilike(like))
            | (Specialist.facility_name.ilike(like))
        )
    items = query.order_by(Specialist.id.asc()).all()
    return {"items": [serialize_specialist(item) for item in items]}
