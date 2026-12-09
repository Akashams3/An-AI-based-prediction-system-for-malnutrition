from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import District, NutritionGuideline, PortalConfig, Specialist
from app.services.ai_service import KEY_INDICATOR_META, ai_service
from app.services.serializers import (
    serialize_district,
    serialize_guideline,
    serialize_specialist,
)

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


@router.get("/ai/status")
def get_ai_status():
    return {
        **ai_service.get_status(),
        "keyIndicatorMeta": KEY_INDICATOR_META,
        "medians": {
            m["key"]: round(ai_service.get_medians().get(m["key"], 0.0), 2)
            for m in KEY_INDICATOR_META
        },
    }


@router.get("/districts/states")
def list_states(db: Session = Depends(get_db)):
    rows = (
        db.query(District.state_name)
        .distinct()
        .order_by(District.state_name.asc())
        .all()
    )
    return {"items": [r[0] for r in rows if r[0]]}


@router.get("/districts")
def list_districts(
    state: Optional[str] = Query(default=None),
    risk_status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=200),
    limit: Optional[int] = Query(default=None, ge=1, le=800),
    db: Session = Depends(get_db),
):
    query = db.query(District)
    if state and state != "All":
        query = query.filter(District.state_name == state)
    if risk_status and risk_status != "All":
        query = query.filter(District.latest_risk_status == risk_status)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (District.district_name.ilike(like))
            | (District.state_name.ilike(like))
            | (District.district_code.ilike(like))
        )

    total = query.count()
    ordered = query.order_by(District.state_name.asc(), District.district_name.asc())

    if limit is not None:
        items = ordered.limit(limit).all()
        return {
            "items": [serialize_district(d) for d in items],
            "total": total,
            "page": 1,
            "pageSize": limit,
            "totalPages": 1,
        }

    offset = (page - 1) * page_size
    items = ordered.offset(offset).limit(page_size).all()
    total_pages = max(1, (total + page_size - 1) // page_size)
    return {
        "items": [serialize_district(d) for d in items],
        "total": total,
        "page": page,
        "pageSize": page_size,
        "totalPages": total_pages,
    }


@router.get("/districts/{district_code}")
def get_district_detail(district_code: str, db: Session = Depends(get_db)):
    district = db.query(District).filter(District.district_code == district_code).first()
    if not district:
        raise HTTPException(status_code=404, detail="District not found.")
    return {
        "district": serialize_district(district, include_indicators=True),
        "keyIndicatorMeta": KEY_INDICATOR_META,
    }


@router.get("/diet-guidelines")
def list_public_diet_guidelines(
    risk_level: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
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
    search: Optional[str] = Query(default=None),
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
