import csv
import io
from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.dependencies import require_admin
from app.models import (
    Assessment,
    Child,
    ChildDietPlan,
    EarlyWarningAlert,
    GeneratedReport,
    NutritionGuideline,
    RiskPrediction,
    Specialist,
    SpecialistReferral,
    User,
)
from app.schemas import (
    AlertCreateRequest,
    AlertReviewRequest,
    AssessmentCreateRequest,
    ChildDietPlanCreateRequest,
    ChildUpdateRequest,
    NutritionGuidelineCreateRequest,
    NutritionGuidelineUpdateRequest,
    ReferralCreateRequest,
    ReferralStatusUpdateRequest,
    ReportGenerateRequest,
    SpecialistCreateRequest,
)
from app.services.ai_service import ai_service
from app.services.code_generator import compute_age_months, generate_code
from app.services.file_storage import delete_uploaded_file, save_child_photo
from app.services.serializers import (
    serialize_alert,
    serialize_assessment,
    serialize_child,
    serialize_diet_plan,
    serialize_guideline,
    serialize_referral,
    serialize_report,
    serialize_specialist,
)

router = APIRouter(prefix="/api/admin", tags=["Admin Clinical Portal"])


def _get_child_by_code(db: Session, child_code: str) -> Child:
    child = (
        db.query(Child)
        .options(joinedload(Child.parent))
        .filter(Child.child_code == child_code)
        .first()
    )
    if not child:
        raise HTTPException(status_code=404, detail="Child record not found.")
    return child


@router.get("/dashboard")
def get_admin_dashboard(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_children = db.query(Child).count()
    total_assessments = db.query(Assessment).count()
    low_risk = db.query(Child).filter(Child.latest_risk_status == "Low Risk").count()
    moderate_risk = db.query(Child).filter(Child.latest_risk_status == "Moderate Risk").count()
    high_risk = db.query(Child).filter(Child.latest_risk_status == "High Risk").count()
    pending_ai = db.query(Child).filter(Child.latest_risk_status == "Pending AI").count()
    pending_alerts = (
        db.query(EarlyWarningAlert)
        .filter(EarlyWarningAlert.status == "Pending Review")
        .count()
    )

    risk_distribution = [
        {"name": "Low Risk", "value": low_risk, "color": "#16A34A"},
        {"name": "Moderate Risk", "value": moderate_risk, "color": "#F59E0B"},
        {"name": "High Risk", "value": high_risk, "color": "#DC2626"},
        {"name": "Pending AI", "value": pending_ai, "color": "#64748B"},
    ]

    # Monthly assessment trends from MySQL
    assessments_all = (
        db.query(Assessment)
        .order_by(Assessment.assessment_date.asc())
        .all()
    )
    buckets: dict[str, dict] = {}
    for a in assessments_all:
        key = a.assessment_date.strftime("%Y-%m")
        label = a.assessment_date.strftime("%b %Y")
        if key not in buckets:
            buckets[key] = {
                "month": label,
                "totalAssessments": 0,
                "highRisk": 0,
                "moderateRisk": 0,
                "lowRisk": 0,
                "pendingAi": 0,
            }
        buckets[key]["totalAssessments"] += 1
        if a.risk_status == "High Risk":
            buckets[key]["highRisk"] += 1
        elif a.risk_status == "Moderate Risk":
            buckets[key]["moderateRisk"] += 1
        elif a.risk_status == "Low Risk":
            buckets[key]["lowRisk"] += 1
        else:
            buckets[key]["pendingAi"] += 1

    monthly_trends = list(buckets.values())[-6:]

    recent_assessments = (
        db.query(Assessment)
        .options(joinedload(Assessment.child), joinedload(Assessment.prediction))
        .order_by(Assessment.assessment_date.desc(), Assessment.id.desc())
        .limit(8)
        .all()
    )

    recent_alerts = (
        db.query(EarlyWarningAlert)
        .options(joinedload(EarlyWarningAlert.child))
        .order_by(EarlyWarningAlert.alert_date.desc(), EarlyWarningAlert.id.desc())
        .limit(5)
        .all()
    )

    def pct(part: int) -> str:
        if total_children == 0:
            return "0% of monitored children"
        return f"{round((part / total_children) * 100, 1)}% of monitored children"

    stats = [
        {
            "id": "total-children",
            "title": "Total Registered Children",
            "value": str(total_children),
            "subtitle": "Active pediatric records",
            "trend": f"{pending_ai} pending AI analysis",
            "color": "blue",
        },
        {
            "id": "total-assessments",
            "title": "Total Assessments",
            "value": str(total_assessments),
            "subtitle": "Recorded screenings",
            "trend": f"{pending_alerts} open alerts",
            "color": "navy",
        },
        {
            "id": "low-risk",
            "title": "Low Risk",
            "value": str(low_risk),
            "subtitle": pct(low_risk),
            "trend": "Within normal thresholds",
            "color": "green",
        },
        {
            "id": "moderate-risk",
            "title": "Moderate Risk",
            "value": str(moderate_risk),
            "subtitle": pct(moderate_risk),
            "trend": "Follow-up recommended",
            "color": "orange",
        },
        {
            "id": "high-risk",
            "title": "High Risk",
            "value": str(high_risk),
            "subtitle": pct(high_risk),
            "trend": "Priority review needed",
            "color": "red",
        },
    ]

    return {
        "stats": stats,
        "riskDistribution": risk_distribution,
        "monthlyTrends": monthly_trends,
        "recentAssessments": [serialize_assessment(a) for a in recent_assessments],
        "recentAlerts": [serialize_alert(al) for al in recent_alerts],
        "pendingAlertsCount": pending_alerts,
        "aiStatus": ai_service.get_status(db),
    }


@router.get("/children")
def list_admin_children(
    search: Optional[str] = Query(default=None),
    risk_status: Optional[str] = Query(default=None),
    gender: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_dir: str = Query(default="desc"),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(Child).options(joinedload(Child.parent))
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (Child.full_name.ilike(like))
            | (Child.child_code.ilike(like))
            | (Child.guardian_name.ilike(like))
            | (Child.region_or_ward.ilike(like))
        )
    if risk_status and risk_status != "All":
        query = query.filter(Child.latest_risk_status == risk_status)
    if gender and gender != "All":
        query = query.filter(Child.gender == gender)

    sort_map = {
        "created_at": Child.created_at,
        "name": Child.full_name,
        "age_months": Child.age_months,
        "latest_assessment_date": Child.latest_assessment_date,
        "risk_status": Child.latest_risk_status,
    }
    col = sort_map.get(sort_by, Child.created_at)
    query = query.order_by(col.asc() if sort_dir == "asc" else col.desc())

    children = query.all()
    return {"items": [serialize_child(c) for c in children]}


@router.post("/children", status_code=status.HTTP_201_CREATED)
async def create_admin_child(
    name: str = Form(..., min_length=2, max_length=150),
    gender: str = Form(...),
    height_cm: float = Form(...),
    weight_kg: float = Form(...),
    dob: Optional[str] = Form(default=None),
    age_months: Optional[int] = Form(default=None),
    muac_cm: Optional[float] = Form(default=None),
    parent_email: Optional[str] = Form(default=None),
    guardian_name: Optional[str] = Form(default=None),
    guardian_phone: Optional[str] = Form(default=None),
    region_or_ward: Optional[str] = Form(default=None),
    notes: Optional[str] = Form(default=None),
    photo: Optional[UploadFile] = File(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if gender not in ("Male", "Female", "Other"):
        raise HTTPException(status_code=400, detail="Gender must be Male, Female, or Other.")
    if height_cm < 30 or height_cm > 220:
        raise HTTPException(status_code=400, detail="Height must be between 30 and 220 cm.")
    if weight_kg < 1 or weight_kg > 150:
        raise HTTPException(status_code=400, detail="Weight must be between 1 and 150 kg.")

    parsed_dob = None
    if dob and dob.strip():
        try:
            parsed_dob = date.fromisoformat(dob.strip())
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date of birth format (YYYY-MM-DD).")

    computed_months = compute_age_months(parsed_dob, age_months)
    if computed_months is None:
        raise HTTPException(status_code=400, detail="Date of Birth or Age in Months is required.")

    parent_user = None
    if parent_email and parent_email.strip():
        parent_user = (
            db.query(User)
            .filter(User.email == parent_email.strip().lower(), User.role == "parent")
            .first()
        )
        if not parent_user:
            raise HTTPException(
                status_code=404,
                detail=f"No registered parent account found with email '{parent_email.strip()}'. Leave blank or enter a registered parent email.",
            )

    photo_path = await save_child_photo(photo)

    child = Child(
        child_code=generate_code(db, Child, "child_code", "CH"),
        parent_id=parent_user.id if parent_user else None,
        registered_by_user_id=current_admin.id,
        full_name=name.strip(),
        date_of_birth=parsed_dob,
        age_months=computed_months,
        gender=gender,
        guardian_name=(guardian_name.strip() if guardian_name and guardian_name.strip() else (parent_user.full_name if parent_user else None)),
        guardian_phone=(guardian_phone.strip() if guardian_phone and guardian_phone.strip() else (parent_user.phone if parent_user else None)),
        region_or_ward=region_or_ward.strip() if region_or_ward and region_or_ward.strip() else None,
        photo_path=photo_path,
        latest_height_cm=height_cm,
        latest_weight_kg=weight_kg,
        latest_muac_cm=muac_cm,
        latest_risk_status="Pending AI",
        notes=notes.strip() if notes and notes.strip() else None,
    )
    db.add(child)
    db.commit()
    db.refresh(child)
    return {"child": serialize_child(child)}


@router.get("/children/{child_code}")
def get_admin_child_detail(
    child_code: str,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, child_code)
    assessments = (
        db.query(Assessment)
        .options(joinedload(Assessment.prediction), joinedload(Assessment.child))
        .filter(Assessment.child_id == child.id)
        .order_by(Assessment.assessment_date.desc(), Assessment.id.desc())
        .all()
    )
    alerts = (
        db.query(EarlyWarningAlert)
        .options(joinedload(EarlyWarningAlert.child))
        .filter(EarlyWarningAlert.child_id == child.id)
        .order_by(EarlyWarningAlert.alert_date.desc(), EarlyWarningAlert.id.desc())
        .all()
    )
    diet_plans = (
        db.query(ChildDietPlan)
        .options(joinedload(ChildDietPlan.child))
        .filter(ChildDietPlan.child_id == child.id)
        .order_by(ChildDietPlan.created_at.desc())
        .all()
    )
    referrals = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.child))
        .filter(SpecialistReferral.child_id == child.id)
        .order_by(SpecialistReferral.created_at.desc())
        .all()
    )

    growth_history = [
        {
            "date": a.assessment_date.isoformat(),
            "heightCm": float(a.height_cm),
            "weightKg": float(a.weight_kg),
            "muacCm": float(a.muac_cm) if a.muac_cm is not None else None,
            "assessmentCode": a.assessment_code,
        }
        for a in reversed(assessments)
    ]

    return {
        "child": serialize_child(child),
        "assessments": [serialize_assessment(a) for a in assessments],
        "alerts": [serialize_alert(al) for al in alerts],
        "dietPlans": [serialize_diet_plan(p) for p in diet_plans],
        "referrals": [serialize_referral(r) for r in referrals],
        "growthHistory": growth_history,
    }


@router.put("/children/{child_code}")
def update_admin_child(
    child_code: str,
    payload: ChildUpdateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, child_code)
    if payload.name is not None:
        child.full_name = payload.name.strip()
    if payload.dob is not None:
        child.date_of_birth = payload.dob
        if payload.ageMonths is None:
            child.age_months = compute_age_months(payload.dob, None)
    if payload.ageMonths is not None:
        child.age_months = payload.ageMonths
    if payload.gender is not None:
        child.gender = payload.gender
    if payload.heightCm is not None:
        child.latest_height_cm = payload.heightCm
    if payload.weightKg is not None:
        child.latest_weight_kg = payload.weightKg
    if payload.muacCm is not None:
        child.latest_muac_cm = payload.muacCm
    if payload.guardianName is not None:
        child.guardian_name = payload.guardianName.strip()
    if payload.guardianPhone is not None:
        child.guardian_phone = payload.guardianPhone.strip()
    if payload.regionOrWard is not None:
        child.region_or_ward = payload.regionOrWard.strip()
    if payload.notes is not None:
        child.notes = payload.notes.strip()

    db.commit()
    db.refresh(child)
    return {"child": serialize_child(child)}


@router.delete("/children/{child_code}")
def delete_admin_child(
    child_code: str,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, child_code)
    photo_path = child.photo_path
    db.delete(child)
    db.commit()
    delete_uploaded_file(photo_path)
    return {"message": f"Child record {child_code} deleted."}


@router.get("/assessments")
def list_admin_assessments(
    search: Optional[str] = Query(default=None),
    risk_status: Optional[str] = Query(default=None),
    ai_status: Optional[str] = Query(default=None),
    child_id: Optional[str] = Query(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Assessment)
        .join(Child, Assessment.child_id == Child.id)
        .options(joinedload(Assessment.child), joinedload(Assessment.prediction))
    )
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (Child.full_name.ilike(like))
            | (Child.child_code.ilike(like))
            | (Assessment.assessment_code.ilike(like))
        )
    if risk_status and risk_status != "All":
        query = query.filter(Assessment.risk_status == risk_status)
    if ai_status and ai_status != "All":
        query = query.filter(Assessment.ai_status == ai_status)
    if child_id:
        query = query.filter(Child.child_code == child_id)

    items = query.order_by(Assessment.assessment_date.desc(), Assessment.id.desc()).all()
    return {
        "items": [serialize_assessment(a) for a in items],
        "aiStatus": ai_service.get_status(db),
    }


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def create_admin_assessment(
    payload: AssessmentCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, payload.child_id)
    assess_date = payload.assessment_date or date.today()
    age_months = compute_age_months(child.date_of_birth, child.age_months)

    assessment = Assessment(
        assessment_code=generate_code(db, Assessment, "assessment_code", "ASM"),
        child_id=child.id,
        submitted_by_user_id=current_admin.id,
        assessment_date=assess_date,
        age_months_at_assessment=age_months,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        muac_cm=payload.muac_cm,
        caregiver_notes=payload.notes.strip() if payload.notes and payload.notes.strip() else None,
        photo_path=child.photo_path,
        ai_status="pending_ai",
        risk_status="Pending AI",
    )
    db.add(assessment)

    child.latest_height_cm = payload.height_cm
    child.latest_weight_kg = payload.weight_kg
    if payload.muac_cm is not None:
        child.latest_muac_cm = payload.muac_cm
    child.latest_assessment_date = assess_date
    if child.latest_risk_status not in ("Low Risk", "Moderate Risk", "High Risk"):
        child.latest_risk_status = "Pending AI"

    db.commit()
    db.refresh(assessment)

    ai_result = ai_service.trigger_assessment_analysis(assessment)
    return {
        "assessment": serialize_assessment(assessment),
        "aiResult": ai_result,
    }


@router.get("/predictions")
def list_admin_predictions(
    risk_status: Optional[str] = Query(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(Assessment).options(
        joinedload(Assessment.child), joinedload(Assessment.prediction)
    )
    if risk_status and risk_status != "All":
        query = query.filter(Assessment.risk_status == risk_status)

    items = query.order_by(Assessment.assessment_date.desc(), Assessment.id.desc()).all()
    return {
        "items": [serialize_assessment(a) for a in items],
        "aiStatus": ai_service.get_status(db),
    }


@router.get("/alerts")
def list_admin_alerts(
    risk_category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    search: Optional[str] = Query(default=None),
    limit: Optional[int] = Query(default=None, ge=1, le=200),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = (
        db.query(EarlyWarningAlert)
        .join(Child, EarlyWarningAlert.child_id == Child.id)
        .options(joinedload(EarlyWarningAlert.child))
    )
    if risk_category and risk_category != "All":
        query = query.filter(EarlyWarningAlert.risk_category == risk_category)
    if status_filter and status_filter != "All":
        query = query.filter(EarlyWarningAlert.status == status_filter)
    if date_from:
        query = query.filter(EarlyWarningAlert.alert_date >= date_from)
    if date_to:
        query = query.filter(EarlyWarningAlert.alert_date <= date_to)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (Child.full_name.ilike(like))
            | (Child.child_code.ilike(like))
            | (EarlyWarningAlert.reason.ilike(like))
        )

    query = query.order_by(EarlyWarningAlert.alert_date.desc(), EarlyWarningAlert.id.desc())
    if limit:
        query = query.limit(limit)

    items = query.all()
    return {"items": [serialize_alert(al) for al in items]}


@router.post("/alerts", status_code=status.HTTP_201_CREATED)
def create_admin_alert(
    payload: AlertCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, payload.child_id)
    assessment = None
    if payload.assessment_id:
        assessment = (
            db.query(Assessment)
            .filter(
                Assessment.assessment_code == payload.assessment_id,
                Assessment.child_id == child.id,
            )
            .first()
        )

    alert = EarlyWarningAlert(
        alert_code=generate_code(db, EarlyWarningAlert, "alert_code", "ALT"),
        child_id=child.id,
        assessment_id=assessment.id if assessment else None,
        alert_date=payload.alert_date or date.today(),
        risk_category=payload.risk_category,
        reason=payload.reason.strip(),
        recommended_action=payload.recommended_action.strip() if payload.recommended_action else None,
        status="Pending Review",
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return {"alert": serialize_alert(alert)}


@router.patch("/alerts/{alert_code}/review")
def review_admin_alert(
    alert_code: str,
    payload: AlertReviewRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    alert = (
        db.query(EarlyWarningAlert)
        .options(joinedload(EarlyWarningAlert.child))
        .filter(EarlyWarningAlert.alert_code == alert_code)
        .first()
    )
    if not alert:
        raise HTTPException(status_code=404, detail="Alert record not found.")

    alert.status = payload.status
    alert.reviewed_by_user_id = current_admin.id
    alert.reviewed_at = datetime.utcnow()
    if payload.review_notes is not None:
        alert.review_notes = payload.review_notes.strip()

    db.commit()
    db.refresh(alert)
    return {"alert": serialize_alert(alert)}


@router.post("/diet-guidelines", status_code=status.HTTP_201_CREATED)
def create_diet_guideline(
    payload: NutritionGuidelineCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    guideline = NutritionGuideline(
        title=payload.title.strip(),
        category=payload.category.strip(),
        target_risk_level=payload.target_risk_level,
        age_group_label=payload.age_group_label.strip(),
        summary=payload.summary.strip(),
        indian_diet_examples=payload.indian_diet_examples.strip(),
        clinical_disclaimer=payload.clinical_disclaimer.strip(),
        is_active=True,
    )
    db.add(guideline)
    db.commit()
    db.refresh(guideline)
    return {"guideline": serialize_guideline(guideline)}


@router.put("/diet-guidelines/{guideline_id}")
def update_diet_guideline(
    guideline_id: int,
    payload: NutritionGuidelineUpdateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    guideline = db.query(NutritionGuideline).filter(NutritionGuideline.id == guideline_id).first()
    if not guideline:
        raise HTTPException(status_code=404, detail="Nutrition guideline not found.")

    for field, attr in [
        ("title", "title"),
        ("category", "category"),
        ("target_risk_level", "target_risk_level"),
        ("age_group_label", "age_group_label"),
        ("summary", "summary"),
        ("indian_diet_examples", "indian_diet_examples"),
        ("clinical_disclaimer", "clinical_disclaimer"),
        ("is_active", "is_active"),
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(guideline, attr, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(guideline)
    return {"guideline": serialize_guideline(guideline)}


@router.delete("/diet-guidelines/{guideline_id}")
def delete_diet_guideline(
    guideline_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    guideline = db.query(NutritionGuideline).filter(NutritionGuideline.id == guideline_id).first()
    if not guideline:
        raise HTTPException(status_code=404, detail="Nutrition guideline not found.")
    db.delete(guideline)
    db.commit()
    return {"message": "Nutrition guideline deleted."}


@router.get("/diet-plans")
def list_admin_diet_plans(
    child_id: Optional[str] = Query(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(ChildDietPlan).options(joinedload(ChildDietPlan.child))
    if child_id:
        child = _get_child_by_code(db, child_id)
        query = query.filter(ChildDietPlan.child_id == child.id)
    plans = query.order_by(ChildDietPlan.created_at.desc()).all()
    return {"items": [serialize_diet_plan(p) for p in plans]}


@router.post("/diet-plans", status_code=status.HTTP_201_CREATED)
def create_admin_diet_plan(
    payload: ChildDietPlanCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, payload.child_id)
    assessment = None
    if payload.assessment_id:
        assessment = (
            db.query(Assessment)
            .filter(
                Assessment.assessment_code == payload.assessment_id,
                Assessment.child_id == child.id,
            )
            .first()
        )
    plan = ChildDietPlan(
        child_id=child.id,
        assessment_id=assessment.id if assessment else None,
        source="clinician",
        protein_guidance=payload.protein_guidance,
        micronutrient_guidance=payload.micronutrient_guidance,
        meal_frequency_guidance=payload.meal_frequency_guidance,
        custom_notes=payload.custom_notes,
        created_by_user_id=current_admin.id,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {"dietPlan": serialize_diet_plan(plan)}


@router.post("/specialists", status_code=status.HTTP_201_CREATED)
def create_specialist(
    payload: SpecialistCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    spec = Specialist(
        name=payload.name.strip(),
        specialty=payload.specialty.strip(),
        facility_name=payload.facility_name.strip(),
        phone=payload.phone.strip() if payload.phone else None,
        email=payload.email.strip().lower() if payload.email else None,
        address=payload.address.strip() if payload.address else None,
        availability=payload.availability.strip() if payload.availability else None,
        is_active=True,
    )
    db.add(spec)
    db.commit()
    db.refresh(spec)
    return {"specialist": serialize_specialist(spec)}


@router.get("/referrals")
def list_admin_referrals(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    refs = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.child), joinedload(SpecialistReferral.specialist))
        .order_by(SpecialistReferral.created_at.desc())
        .all()
    )
    return {"items": [serialize_referral(r) for r in refs]}


@router.post("/referrals", status_code=status.HTTP_201_CREATED)
def create_admin_referral(
    payload: ReferralCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    child = _get_child_by_code(db, payload.child_id)
    assessment = None
    if payload.assessment_id:
        assessment = (
            db.query(Assessment)
            .filter(
                Assessment.assessment_code == payload.assessment_id,
                Assessment.child_id == child.id,
            )
            .first()
        )
    ref = SpecialistReferral(
        referral_code=generate_code(db, SpecialistReferral, "referral_code", "REF"),
        child_id=child.id,
        assessment_id=assessment.id if assessment else None,
        specialist_id=payload.specialist_id,
        priority=payload.priority,
        reason=payload.reason.strip(),
        recommended_timeframe=payload.recommended_timeframe.strip() if payload.recommended_timeframe else None,
        status="Pending",
        referred_by_user_id=current_admin.id,
    )
    db.add(ref)
    db.commit()
    db.refresh(ref)
    return {"referral": serialize_referral(ref)}


@router.patch("/referrals/{referral_code}")
def update_admin_referral_status(
    referral_code: str,
    payload: ReferralStatusUpdateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ref = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.child), joinedload(SpecialistReferral.specialist))
        .filter(SpecialistReferral.referral_code == referral_code)
        .first()
    )
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found.")
    ref.status = payload.status
    db.commit()
    db.refresh(ref)
    return {"referral": serialize_referral(ref)}


def _compute_report_summary(
    db: Session,
    risk_status: Optional[str],
    date_from: Optional[date],
    date_to: Optional[date],
) -> dict:
    child_query = db.query(Child)
    assess_query = db.query(Assessment).join(Child, Assessment.child_id == Child.id).options(
        joinedload(Assessment.child), joinedload(Assessment.prediction)
    )
    alert_query = db.query(EarlyWarningAlert)

    if risk_status and risk_status != "All":
        child_query = child_query.filter(Child.latest_risk_status == risk_status)
        assess_query = assess_query.filter(Assessment.risk_status == risk_status)
        if risk_status in ("Low Risk", "Moderate Risk", "High Risk"):
            alert_query = alert_query.filter(EarlyWarningAlert.risk_category == risk_status)

    if date_from:
        assess_query = assess_query.filter(Assessment.assessment_date >= date_from)
        alert_query = alert_query.filter(EarlyWarningAlert.alert_date >= date_from)
    if date_to:
        assess_query = assess_query.filter(Assessment.assessment_date <= date_to)
        alert_query = alert_query.filter(EarlyWarningAlert.alert_date <= date_to)

    children = child_query.all()
    assessments = assess_query.order_by(Assessment.assessment_date.desc(), Assessment.id.desc()).all()
    alerts = alert_query.all()

    risk_breakdown = {
        "Low Risk": sum(1 for c in children if c.latest_risk_status == "Low Risk"),
        "Moderate Risk": sum(1 for c in children if c.latest_risk_status == "Moderate Risk"),
        "High Risk": sum(1 for c in children if c.latest_risk_status == "High Risk"),
        "Pending AI": sum(1 for c in children if c.latest_risk_status == "Pending AI"),
    }
    gender_breakdown = {
        "Male": sum(1 for c in children if c.gender == "Male"),
        "Female": sum(1 for c in children if c.gender == "Female"),
        "Other": sum(1 for c in children if c.gender == "Other"),
    }

    return {
        "totalChildren": len(children),
        "totalAssessments": len(assessments),
        "totalAlerts": len(alerts),
        "pendingAlerts": sum(1 for a in alerts if a.status == "Pending Review"),
        "riskBreakdown": risk_breakdown,
        "genderBreakdown": gender_breakdown,
        "assessments": [serialize_assessment(a) for a in assessments],
    }


@router.get("/reports/summary")
def get_report_summary(
    risk_status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    summary = _compute_report_summary(db, risk_status, date_from, date_to)
    return {
        "summary": summary,
        "aiStatus": ai_service.get_status(db),
    }


@router.get("/reports")
def list_generated_reports(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    reports = db.query(GeneratedReport).order_by(GeneratedReport.created_at.desc()).all()
    return {"items": [serialize_report(r) for r in reports]}


@router.post("/reports", status_code=status.HTTP_201_CREATED)
def save_generated_report(
    payload: ReportGenerateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    summary = _compute_report_summary(
        db, payload.risk_status, payload.date_from, payload.date_to
    )
    compact_summary = {
        "totalAlerts": summary["totalAlerts"],
        "pendingAlerts": summary["pendingAlerts"],
        "riskBreakdown": summary["riskBreakdown"],
        "genderBreakdown": summary["genderBreakdown"],
    }
    report = GeneratedReport(
        report_code=generate_code(db, GeneratedReport, "report_code", "RPT"),
        generated_by_user_id=current_admin.id,
        title=payload.title.strip(),
        filter_risk_status=payload.risk_status or "All",
        date_from=payload.date_from,
        date_to=payload.date_to,
        total_children_count=summary["totalChildren"],
        total_assessments_count=summary["totalAssessments"],
        summary_json=compact_summary,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"report": serialize_report(report)}


@router.get("/reports/export")
def export_report_csv(
    risk_status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    summary = _compute_report_summary(db, risk_status, date_from, date_to)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Assessment ID",
            "Child ID",
            "Child Name",
            "Gender",
            "Age (Months)",
            "Assessment Date",
            "Height (cm)",
            "Weight (kg)",
            "MUAC (cm)",
            "AI Status",
            "Risk Status",
            "WFA Z-Score",
            "HFA Z-Score",
            "WFH Z-Score",
            "BAZ Z-Score",
        ]
    )
    for row in summary["assessments"]:
        pred = row.get("prediction") or {}
        writer.writerow(
            [
                row["id"],
                row["childId"],
                row["childName"],
                row["gender"],
                row["ageMonths"],
                row["assessmentDate"],
                row["heightCm"],
                row["weightKg"],
                row["muacCm"] if row["muacCm"] is not None else "",
                row["aiStatus"],
                row["riskStatus"],
                pred.get("wfaZScore", ""),
                pred.get("hfaZScore", ""),
                pred.get("wfhZScore", ""),
                pred.get("bazZScore", ""),
            ]
        )

    output.seek(0)
    filename = f"nutriguard-report-{date.today().isoformat()}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
