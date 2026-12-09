from datetime import date, datetime
import io
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
import pandas as pd
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.dependencies import require_parent
from app.models import (
    CoordinatorNotification,
    District,
    EarlyWarningAlert,
    GroupAssessment,
    GroupDietPlan,
    NutritionGuideline,
    Specialist,
    SpecialistReferral,
    User,
)
from app.schemas import (
    CoordinatorNotificationReportRequest,
    GroupPredictionRequest,
    WorkflowStatusUpdateRequest,
)
from app.services.ai_service import ai_service
from app.services.code_generator import generate_code
from app.services.serializers import (
    serialize_alert,
    serialize_diet_plan,
    serialize_group_assessment,
    serialize_guideline,
    serialize_notification,
    serialize_referral,
    serialize_specialist,
)

router = APIRouter(prefix="/api/parent", tags=["Coordinator / Regional Portal"])


def _get_guidelines_map(db: Session) -> dict[int, NutritionGuideline]:
    return {g.id: g for g in db.query(NutritionGuideline).all()}


def _scoped_assessments_query(db: Session, user: User):
    query = db.query(GroupAssessment).options(joinedload(GroupAssessment.district))
    if user.assigned_state and user.assigned_district:
        return query.filter(
            GroupAssessment.state_name == user.assigned_state,
            GroupAssessment.district_name == user.assigned_district,
        )
    return query.filter(GroupAssessment.submitted_by_user_id == user.id)


def run_and_store_group_prediction(
    db: Session,
    user: User,
    payload: GroupPredictionRequest,
) -> GroupAssessment:
    district = None
    merged_indicators = dict(ai_service.get_medians())

    if payload.district_code:
        district = (
            db.query(District)
            .filter(District.district_code == payload.district_code)
            .first()
        )
        if not district:
            raise HTTPException(status_code=404, detail="Selected district not found.")
        if isinstance(district.indicators_json, dict):
            merged_indicators.update(district.indicators_json)

    for k, v in (payload.indicators or {}).items():
        if v is not None and v != "":
            merged_indicators[k] = v

    pred = ai_service.predict(merged_indicators)
    assess_date = payload.assessment_date or date.today()
    sample_hh = merged_indicators.get("Number of Households surveyed")

    state_name = district.state_name if district else payload.state_name.strip()
    district_name = district.district_name if district else payload.district_name.strip()

    # Enforce coordinator state/district scope if submitting as coordinator
    if user.role == "parent" and user.assigned_state and user.assigned_district:
        state_name = user.assigned_state
        district_name = user.assigned_district
        if not district:
            district = (
                db.query(District)
                .filter(
                    District.state_name == state_name,
                    District.district_name == district_name,
                )
                .first()
            )

    ga = GroupAssessment(
        assessment_code=generate_code(db, GroupAssessment, "assessment_code", "GRP"),
        district_id=district.id if district else None,
        submitted_by_user_id=user.id,
        group_name=payload.group_name.strip(),
        state_name=state_name,
        district_name=district_name,
        assessment_date=assess_date,
        sample_households=int(float(sample_hh)) if sample_hh is not None else None,
        stunting_pct=pred["stuntingPct"],
        wasting_pct=pred["wastingPct"],
        underweight_pct=pred["underweightPct"],
        risk_status=pred["riskStatus"],
        model_version=pred["modelVersion"],
        contributing_factors=pred["contributingFactors"],
        explanation=pred["explanation"],
        recommended_followup=pred["recommendedFollowup"],
        input_indicators_json=pred["resolvedIndicators"],
        notes=payload.notes.strip() if payload.notes and payload.notes.strip() else None,
    )
    db.add(ga)
    db.flush()

    if district:
        district.latest_risk_status = pred["riskStatus"]

    if pred["riskStatus"] in ("Moderate Risk", "High Risk"):
        alert = EarlyWarningAlert(
            alert_code=generate_code(db, EarlyWarningAlert, "alert_code", "ALT"),
            group_assessment_id=ga.id,
            district_id=district.id if district else None,
            group_name=ga.group_name,
            state_name=ga.state_name,
            alert_date=assess_date,
            risk_category=pred["riskStatus"],
            reason=pred["explanation"],
            recommended_action=pred["recommendedFollowup"],
            status="Pending Review",
        )
        db.add(alert)

    db.commit()
    db.refresh(ga)
    return ga


@router.get("/dashboard")
def get_coordinator_dashboard(
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    assessments = (
        _scoped_assessments_query(db, current_user)
        .order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc())
        .all()
    )
    assessment_ids = [a.id for a in assessments]

    referrals_count = 0
    diet_plans_count = 0
    if assessment_ids:
        referrals_count = (
            db.query(SpecialistReferral)
            .filter(
                SpecialistReferral.group_assessment_id.in_(assessment_ids),
                SpecialistReferral.status.in_(["Pending", "Scheduled"]),
            )
            .count()
        )
        diet_plans_count = (
            db.query(GroupDietPlan)
            .filter(GroupDietPlan.group_assessment_id.in_(assessment_ids))
            .count()
        )

    high_risk = sum(1 for a in assessments if a.risk_status == "High Risk")
    moderate_risk = sum(1 for a in assessments if a.risk_status == "Moderate Risk")

    return {
        "assessments": [serialize_group_assessment(a) for a in assessments[:10]],
        "stats": {
            "totalAssessments": len(assessments),
            "highRiskCount": high_risk,
            "moderateRiskCount": moderate_risk,
            "activeReferrals": referrals_count,
            "dietPlansCount": diet_plans_count,
        },
        "aiStatus": ai_service.get_status(),
    }


@router.get("/assessments")
def list_coordinator_assessments(
    search: Optional[str] = Query(default=None),
    risk_status: Optional[str] = Query(default=None),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    query = _scoped_assessments_query(db, current_user)
    if risk_status and risk_status != "All":
        query = query.filter(GroupAssessment.risk_status == risk_status)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (GroupAssessment.group_name.ilike(like))
            | (GroupAssessment.district_name.ilike(like))
            | (GroupAssessment.state_name.ilike(like))
            | (GroupAssessment.assessment_code.ilike(like))
        )
    items = query.order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc()).all()
    return {"items": [serialize_group_assessment(a) for a in items]}


@router.get("/assessments/{assessment_code}")
def get_coordinator_assessment_detail(
    assessment_code: str,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    ga = (
        _scoped_assessments_query(db, current_user)
        .filter(GroupAssessment.assessment_code == assessment_code)
        .first()
    )
    if not ga:
        raise HTTPException(
            status_code=404,
            detail="Group assessment not found for your assigned State and District.",
        )

    guidelines_map = _get_guidelines_map(db)
    diet_plans = (
        db.query(GroupDietPlan)
        .filter(GroupDietPlan.group_assessment_id == ga.id)
        .order_by(GroupDietPlan.created_at.desc())
        .all()
    )
    referrals = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.specialist))
        .filter(SpecialistReferral.group_assessment_id == ga.id)
        .order_by(SpecialistReferral.created_at.desc())
        .all()
    )

    return {
        "assessment": serialize_group_assessment(ga, include_indicators=True),
        "dietPlans": [serialize_diet_plan(p, guidelines_map) for p in diet_plans],
        "referrals": [serialize_referral(r) for r in referrals],
    }


@router.post("/assessments/predict", status_code=status.HTTP_201_CREATED)
def predict_coordinator_group(
    payload: GroupPredictionRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    if (
        current_user.assigned_state
        and current_user.assigned_district
        and (
            payload.state_name.strip().lower() != current_user.assigned_state.lower()
            or payload.district_name.strip().lower() != current_user.assigned_district.lower()
        )
    ):
        raise HTTPException(
            status_code=403,
            detail=f"You can only submit reports for your assigned district ({current_user.assigned_district}, {current_user.assigned_state}).",
        )
    ga = run_and_store_group_prediction(db, current_user, payload)
    return {"assessment": serialize_group_assessment(ga)}


@router.post("/assessments/predict-csv", status_code=status.HTTP_201_CREATED)
async def predict_coordinator_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a valid .csv file.")
    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception:
        raise HTTPException(status_code=400, detail="Unable to parse CSV file.")

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")

    created = []
    for idx, row in df.head(50).iterrows():
        row_dict = row.to_dict()
        group_name = str(
            row_dict.get("District Names")
            or current_user.assigned_district
            or f"CSV Group {idx + 1}"
        ).strip()
        state_name = current_user.assigned_state or str(row_dict.get("State/UT") or "CSV Upload").strip()
        district_name = current_user.assigned_district or group_name
        payload = GroupPredictionRequest(
            group_name=group_name,
            state_name=state_name,
            district_name=district_name,
            indicators=row_dict,
            notes="Batch CSV group prediction",
        )
        ga = run_and_store_group_prediction(db, current_user, payload)
        created.append(serialize_group_assessment(ga))

    return {"items": created, "count": len(created)}


@router.delete("/assessments/{assessment_code}")
def delete_coordinator_assessment(
    assessment_code: str,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    ga = (
        _scoped_assessments_query(db, current_user)
        .filter(GroupAssessment.assessment_code == assessment_code)
        .first()
    )
    if not ga:
        raise HTTPException(status_code=404, detail="Group assessment not found.")
    db.delete(ga)
    db.commit()
    return {"message": "Group assessment deleted."}


@router.get("/guidance")
def get_coordinator_guidance(
    assessment_id: Optional[str] = Query(default=None),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    assessments = (
        _scoped_assessments_query(db, current_user)
        .order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc())
        .all()
    )
    selected = None
    if assessment_id:
        selected = next((a for a in assessments if a.assessment_code == assessment_id), None)
    elif assessments:
        selected = assessments[0]

    guidelines_map = _get_guidelines_map(db)
    diet_plans = []
    if selected:
        diet_plans = (
            db.query(GroupDietPlan)
            .filter(GroupDietPlan.group_assessment_id == selected.id)
            .order_by(GroupDietPlan.created_at.desc())
            .all()
        )

    risk_level = selected.risk_status if selected else None
    g_query = db.query(NutritionGuideline).filter(NutritionGuideline.is_active == True)
    if risk_level:
        g_query = g_query.filter(NutritionGuideline.target_risk_level.in_(["All", risk_level]))
    guidelines = g_query.order_by(NutritionGuideline.id.asc()).all()

    return {
        "assessments": [serialize_group_assessment(a) for a in assessments],
        "selectedAssessment": serialize_group_assessment(selected) if selected else None,
        "dietPlans": [serialize_diet_plan(p, guidelines_map) for p in diet_plans],
        "guidelines": [serialize_guideline(g) for g in guidelines],
        "aiStatus": ai_service.get_status(),
    }


@router.get("/referrals")
def get_coordinator_referrals(
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    assessments = _scoped_assessments_query(db, current_user).all()
    ids = [a.id for a in assessments]
    referrals = []
    if ids:
        referrals = (
            db.query(SpecialistReferral)
            .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.group_assessment))
            .filter(SpecialistReferral.group_assessment_id.in_(ids))
            .order_by(SpecialistReferral.created_at.desc())
            .all()
        )

    specialists = (
        db.query(Specialist)
        .filter(Specialist.is_active == True)
        .order_by(Specialist.id.asc())
        .all()
    )

    return {
        "referrals": [serialize_referral(r) for r in referrals],
        "specialists": [serialize_specialist(s) for s in specialists],
        "aiStatus": ai_service.get_status(),
    }


def _scoped_notifications_query(db: Session, user: User):
    query = db.query(CoordinatorNotification)
    if user.assigned_state and user.assigned_district:
        return query.filter(
            or_(
                and_(
                    CoordinatorNotification.target_state.is_(None),
                    CoordinatorNotification.target_district.is_(None),
                ),
                and_(
                    CoordinatorNotification.target_state == user.assigned_state,
                    CoordinatorNotification.target_district.is_(None),
                ),
                and_(
                    CoordinatorNotification.target_state == user.assigned_state,
                    CoordinatorNotification.target_district == user.assigned_district,
                ),
            )
        )
    return query.filter(
        CoordinatorNotification.target_state.is_(None),
        CoordinatorNotification.target_district.is_(None),
    )


@router.get("/notifications")
def get_coordinator_notifications_hub(
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    notifications = (
        _scoped_notifications_query(db, current_user)
        .order_by(CoordinatorNotification.created_at.desc(), CoordinatorNotification.id.desc())
        .all()
    )

    assessments = (
        _scoped_assessments_query(db, current_user)
        .order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc())
        .all()
    )
    ids = [a.id for a in assessments]
    guidelines_map = _get_guidelines_map(db)

    alerts = []
    diet_plans = []
    referrals = []
    if ids:
        alerts = (
            db.query(EarlyWarningAlert)
            .options(joinedload(EarlyWarningAlert.group_assessment))
            .filter(EarlyWarningAlert.group_assessment_id.in_(ids))
            .order_by(EarlyWarningAlert.alert_date.desc(), EarlyWarningAlert.id.desc())
            .all()
        )
        diet_plans = (
            db.query(GroupDietPlan)
            .filter(GroupDietPlan.group_assessment_id.in_(ids))
            .order_by(GroupDietPlan.created_at.desc(), GroupDietPlan.id.desc())
            .all()
        )
        referrals = (
            db.query(SpecialistReferral)
            .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.group_assessment))
            .filter(SpecialistReferral.group_assessment_id.in_(ids))
            .order_by(SpecialistReferral.created_at.desc(), SpecialistReferral.id.desc())
            .all()
        )

    pending_notifications = sum(1 for n in notifications if n.status == "Pending")

    return {
        "notifications": [serialize_notification(n) for n in notifications],
        "alerts": [serialize_alert(a) for a in alerts],
        "dietPlans": [serialize_diet_plan(p, guidelines_map) for p in diet_plans],
        "referrals": [serialize_referral(r) for r in referrals],
        "assessments": [serialize_group_assessment(a) for a in assessments],
        "counts": {
            "pendingNotifications": pending_notifications,
            "alertsCount": len(alerts),
            "dietPlansCount": len(diet_plans),
            "referralsCount": len(referrals),
        },
    }


@router.patch("/notifications/{notification_code}/report")
def mark_notification_reported(
    notification_code: str,
    payload: CoordinatorNotificationReportRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    notif = (
        _scoped_notifications_query(db, current_user)
        .filter(CoordinatorNotification.notification_code == notification_code)
        .first()
    )
    if not notif:
        raise HTTPException(
            status_code=404,
            detail="Notification not found for your assigned State and District.",
        )
    notif.status = "Reported"
    notif.reported_by_user_id = current_user.id
    notif.reported_assessment_code = (
        payload.reported_assessment_code.strip()
        if payload.reported_assessment_code and payload.reported_assessment_code.strip()
        else None
    )
    notif.coordinator_reply = (
        payload.coordinator_reply.strip()
        if payload.coordinator_reply and payload.coordinator_reply.strip()
        else None
    )
    notif.reported_at = datetime.utcnow()
    db.commit()
    db.refresh(notif)
    return {"notification": serialize_notification(notif)}


def _apply_coordinator_status(record, new_status: str, notes: Optional[str]):
    now = datetime.utcnow()
    record.coordinator_status = new_status
    if new_status == "Received" and not record.coordinator_received_at:
        record.coordinator_received_at = now
    elif new_status == "Evaluated":
        if not record.coordinator_received_at:
            record.coordinator_received_at = now
        record.coordinator_evaluated_at = now
    if notes is not None:
        record.coordinator_notes = notes.strip() or None


@router.patch("/alerts/{alert_code}/status")
def update_coordinator_alert_status(
    alert_code: str,
    payload: WorkflowStatusUpdateRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    scoped_ids = [a.id for a in _scoped_assessments_query(db, current_user).all()]
    alert = (
        db.query(EarlyWarningAlert)
        .options(joinedload(EarlyWarningAlert.group_assessment))
        .filter(
            EarlyWarningAlert.alert_code == alert_code,
            EarlyWarningAlert.group_assessment_id.in_(scoped_ids) if scoped_ids else False,
        )
        .first()
    )
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found for your assigned State and District.")
    _apply_coordinator_status(alert, payload.status, payload.notes)
    alert.status = "Reviewed" if payload.status == "Received" else "Resolved"
    alert.reviewed_by_user_id = current_user.id
    alert.reviewed_at = datetime.utcnow()
    db.commit()
    db.refresh(alert)
    return {"alert": serialize_alert(alert)}


@router.patch("/diet-plans/{plan_id}/status")
def update_coordinator_diet_plan_status(
    plan_id: int,
    payload: WorkflowStatusUpdateRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    scoped_ids = [a.id for a in _scoped_assessments_query(db, current_user).all()]
    plan = (
        db.query(GroupDietPlan)
        .options(joinedload(GroupDietPlan.group_assessment))
        .filter(
            GroupDietPlan.id == plan_id,
            GroupDietPlan.group_assessment_id.in_(scoped_ids) if scoped_ids else False,
        )
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Diet plan not found for your assigned State and District.")
    _apply_coordinator_status(plan, payload.status, payload.notes)
    db.commit()
    db.refresh(plan)
    return {"dietPlan": serialize_diet_plan(plan, _get_guidelines_map(db))}


@router.patch("/referrals/{referral_code}/status")
def update_coordinator_referral_status(
    referral_code: str,
    payload: WorkflowStatusUpdateRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    scoped_ids = [a.id for a in _scoped_assessments_query(db, current_user).all()]
    referral = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.group_assessment))
        .filter(
            SpecialistReferral.referral_code == referral_code,
            SpecialistReferral.group_assessment_id.in_(scoped_ids) if scoped_ids else False,
        )
        .first()
    )
    if not referral:
        raise HTTPException(status_code=404, detail="Referral not found for your assigned State and District.")
    _apply_coordinator_status(referral, payload.status, payload.notes)
    referral.status = "Scheduled" if payload.status == "Received" else "Completed"
    db.commit()
    db.refresh(referral)
    return {"referral": serialize_referral(referral)}


@router.patch("/notifications/{notification_code}/status")
def update_coordinator_notification_status(
    notification_code: str,
    payload: WorkflowStatusUpdateRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    notif = (
        _scoped_notifications_query(db, current_user)
        .filter(CoordinatorNotification.notification_code == notification_code)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found for your assigned State and District.")
    notif.status = payload.status
    notif.reported_by_user_id = current_user.id
    if payload.notes is not None:
        notif.coordinator_reply = payload.notes.strip() or None
    if payload.status == "Evaluated":
        notif.reported_at = datetime.utcnow()
    db.commit()
    db.refresh(notif)
    return {"notification": serialize_notification(notif)}
