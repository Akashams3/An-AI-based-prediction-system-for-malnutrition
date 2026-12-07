from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, UserPreference
from app.schemas import UserPreferencesSchema
from app.services.serializers import serialize_preferences

router = APIRouter(prefix="/api/settings", tags=["Settings"])


def _get_or_create_preferences(db: Session, user: User) -> UserPreference:
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not prefs:
        prefs = UserPreference(user_id=user.id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
    return prefs


@router.get("/preferences")
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = _get_or_create_preferences(db, current_user)
    return {"preferences": serialize_preferences(prefs)}


@router.put("/preferences")
def update_preferences(
    payload: UserPreferencesSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = _get_or_create_preferences(db, current_user)
    prefs.high_risk_alerts = payload.highRiskAlerts
    prefs.moderate_risk_followup = payload.moderateRiskFollowup
    prefs.daily_summary_digest = payload.dailySummaryDigest
    prefs.compact_tables = payload.compactTables
    prefs.records_per_page = payload.recordsPerPage
    db.commit()
    db.refresh(prefs)
    return {"preferences": serialize_preferences(prefs)}
