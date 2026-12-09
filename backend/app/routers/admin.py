import csv
import io
from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
import pandas as pd
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.dependencies import require_admin
from app.models import (
    CoordinatorNotification,
    District,
    EarlyWarningAlert,
    GeneratedReport,
    GroupAssessment,
    GroupDietPlan,
    NutritionGuideline,
    Specialist,
    SpecialistReferral,
    User,
)
from app.routers.parent import run_and_store_group_prediction
from app.schemas import (
    AlertCreateRequest,
    AlertReviewRequest,
    CoordinatorNotificationCreateRequest,
    GroupDietPlanCreateRequest,
    GroupPredictionRequest,
    NutritionGuidelineCreateRequest,
    NutritionGuidelineUpdateRequest,
    ReferralCreateRequest,
    ReferralStatusUpdateRequest,
    ReportGenerateRequest,
    SpecialistCreateRequest,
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
    serialize_report,
    serialize_specialist,
)

router = APIRouter(prefix="/api/admin", tags=["Admin Clinical Portal"])


def _get_group_assessment(db: Session, code: str) -> GroupAssessment:
    ga = (
        db.query(GroupAssessment)
        .options(joinedload(GroupAssessment.district))
        .filter(GroupAssessment.assessment_code == code)
        .first()
    )
    if not ga:
        raise HTTPException(status_code=404, detail="Group assessment not found.")
    return ga


@router.get("/dashboard")
def get_admin_dashboard(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_districts = db.query(District).count()
    assessments = (
        db.query(GroupAssessment)
        .options(joinedload(GroupAssessment.district))
        .order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc())
        .all()
    )
    total_assessments = len(assessments)

    if total_assessments > 0:
        low_risk = sum(1 for a in assessments if a.risk_status == "Low Risk")
        moderate_risk = sum(1 for a in assessments if a.risk_status == "Moderate Risk")
        high_risk = sum(1 for a in assessments if a.risk_status == "High Risk")
        avg_stunting = round(sum(float(a.stunting_pct) for a in assessments) / total_assessments, 1)
        avg_wasting = round(sum(float(a.wasting_pct) for a in assessments) / total_assessments, 1)
        avg_underweight = round(sum(float(a.underweight_pct) for a in assessments) / total_assessments, 1)
    else:
        # Summarize baseline districts from MySQL when no custom assessments yet
        districts = db.query(District).all()
        low_risk = sum(1 for d in districts if d.latest_risk_status == "Low Risk")
        moderate_risk = sum(1 for d in districts if d.latest_risk_status == "Moderate Risk")
        high_risk = sum(1 for d in districts if d.latest_risk_status == "High Risk")
        avg_stunting = 0.0
        avg_wasting = 0.0
        avg_underweight = 0.0

    pending_alerts = (
        db.query(EarlyWarningAlert)
        .filter(EarlyWarningAlert.status == "Pending Review")
        .count()
    )

    risk_distribution = [
        {"name": "Low Risk", "value": low_risk, "color": "#16A34A"},
        {"name": "Moderate Risk", "value": moderate_risk, "color": "#F59E0B"},
        {"name": "High Risk", "value": high_risk, "color": "#DC2626"},
    ]

    # Monthly assessment trends
    buckets: dict[str, dict] = {}
    for a in reversed(assessments):
        key = a.assessment_date.strftime("%Y-%m")
        label = a.assessment_date.strftime("%b %Y")
        if key not in buckets:
            buckets[key] = {
                "month": label,
                "totalAssessments": 0,
                "highRisk": 0,
                "moderateRisk": 0,
            }
        buckets[key]["totalAssessments"] += 1
        if a.risk_status == "High Risk":
            buckets[key]["highRisk"] += 1
        elif a.risk_status == "Moderate Risk":
            buckets[key]["moderateRisk"] += 1

    monthly_trends = list(buckets.values())[-6:]

    recent_alerts = (
        db.query(EarlyWarningAlert)
        .options(joinedload(EarlyWarningAlert.group_assessment))
        .order_by(EarlyWarningAlert.alert_date.desc(), EarlyWarningAlert.id.desc())
        .limit(5)
        .all()
    )

    stats = [
        {
            "id": "total-districts",
            "title": "Districts in Database",
            "value": str(total_districts),
            "subtitle": "NFHS-5 baseline regions",
            "trend": "Ready for group screening",
            "color": "blue",
        },
        {
            "id": "total-assessments",
            "title": "Group Assessments",
            "value": str(total_assessments),
            "subtitle": f"Avg Stunting: {avg_stunting}%",
            "trend": f"Avg Wasting: {avg_wasting}% • UW: {avg_underweight}%",
            "color": "navy",
        },
        {
            "id": "low-risk",
            "title": "Low Risk",
            "value": str(low_risk),
            "subtitle": "Below WHO moderate cutoffs",
            "trend": "Routine surveillance",
            "color": "green",
        },
        {
            "id": "moderate-risk",
            "title": "Moderate Risk",
            "value": str(moderate_risk),
            "subtitle": "Elevated prevalence",
            "trend": "Monthly nutrition camp",
            "color": "orange",
        },
        {
            "id": "high-risk",
            "title": "High Risk",
            "value": str(high_risk),
            "subtitle": f"{pending_alerts} pending alerts",
            "trend": "Priority intervention needed",
            "color": "red",
        },
    ]

    return {
        "stats": stats,
        "riskDistribution": risk_distribution,
        "monthlyTrends": monthly_trends,
        "recentAssessments": [serialize_group_assessment(a) for a in assessments[:8]],
        "recentAlerts": [serialize_alert(al) for al in recent_alerts],
        "pendingAlertsCount": pending_alerts,
        "aiStatus": ai_service.get_status(),
    }


@router.get("/groups")
def list_admin_groups(
    search: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    risk_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_dir: str = Query(default="desc"),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(GroupAssessment).options(joinedload(GroupAssessment.district))
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (GroupAssessment.group_name.ilike(like))
            | (GroupAssessment.district_name.ilike(like))
            | (GroupAssessment.state_name.ilike(like))
            | (GroupAssessment.assessment_code.ilike(like))
        )
    if state and state != "All":
        query = query.filter(GroupAssessment.state_name == state)
    if risk_status and risk_status != "All":
        query = query.filter(GroupAssessment.risk_status == risk_status)

    sort_map = {
        "created_at": GroupAssessment.created_at,
        "group_name": GroupAssessment.group_name,
        "stunting_pct": GroupAssessment.stunting_pct,
        "wasting_pct": GroupAssessment.wasting_pct,
        "underweight_pct": GroupAssessment.underweight_pct,
        "risk_status": GroupAssessment.risk_status,
    }
    col = sort_map.get(sort_by, GroupAssessment.created_at)
    query = query.order_by(col.asc() if sort_dir == "asc" else col.desc())

    items = query.all()
    return {"items": [serialize_group_assessment(a) for a in items]}


@router.get("/groups/{assessment_code}")
def get_admin_group_detail(
    assessment_code: str,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ga = _get_group_assessment(db, assessment_code)
    alerts = (
        db.query(EarlyWarningAlert)
        .options(joinedload(EarlyWarningAlert.group_assessment))
        .filter(EarlyWarningAlert.group_assessment_id == ga.id)
        .order_by(EarlyWarningAlert.alert_date.desc())
        .all()
    )
    guidelines_map = {g.id: g for g in db.query(NutritionGuideline).all()}
    diet_plans = (
        db.query(GroupDietPlan)
        .options(joinedload(GroupDietPlan.group_assessment))
        .filter(GroupDietPlan.group_assessment_id == ga.id)
        .order_by(GroupDietPlan.created_at.desc())
        .all()
    )
    referrals = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.group_assessment))
        .filter(SpecialistReferral.group_assessment_id == ga.id)
        .order_by(SpecialistReferral.created_at.desc())
        .all()
    )

    history = []
    if ga.district_id:
        hist_rows = (
            db.query(GroupAssessment)
            .filter(GroupAssessment.district_id == ga.district_id)
            .order_by(GroupAssessment.assessment_date.asc(), GroupAssessment.id.asc())
            .all()
        )
        history = [
            {
                "date": h.assessment_date.isoformat(),
                "stuntingPct": float(h.stunting_pct),
                "wastingPct": float(h.wasting_pct),
                "underweightPct": float(h.underweight_pct),
                "assessmentCode": h.assessment_code,
            }
            for h in hist_rows
        ]

    return {
        "assessment": serialize_group_assessment(ga, include_indicators=True),
        "alerts": [serialize_alert(al) for al in alerts],
        "dietPlans": [serialize_diet_plan(p, guidelines_map) for p in diet_plans],
        "referrals": [serialize_referral(r) for r in referrals],
        "trendHistory": history,
    }


@router.delete("/groups/{assessment_code}")
def delete_admin_group_assessment(
    assessment_code: str,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ga = _get_group_assessment(db, assessment_code)
    db.delete(ga)
    db.commit()
    return {"message": f"Group assessment {assessment_code} deleted."}


@router.post("/assessments/predict", status_code=status.HTTP_201_CREATED)
def predict_admin_group(
    payload: GroupPredictionRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ga = run_and_store_group_prediction(db, current_admin, payload)
    return {"assessment": serialize_group_assessment(ga)}


@router.post("/assessments/predict-csv", status_code=status.HTTP_201_CREATED)
async def predict_admin_csv(
    file: UploadFile = File(...),
    current_admin: User = Depends(require_admin),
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
        group_name = str(row_dict.get("District Names") or f"CSV Group {idx + 1}").strip()
        state_name = str(row_dict.get("State/UT") or "CSV Upload").strip()
        payload = GroupPredictionRequest(
            group_name=group_name,
            state_name=state_name,
            district_name=group_name,
            indicators=row_dict,
            notes="Admin CSV batch prediction",
        )
        ga = run_and_store_group_prediction(db, current_admin, payload)
        created.append(serialize_group_assessment(ga))

    return {"items": created, "count": len(created)}


@router.get("/predictions")
def list_admin_predictions(
    risk_status: Optional[str] = Query(default=None),
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(GroupAssessment).options(joinedload(GroupAssessment.district))
    if risk_status and risk_status != "All":
        query = query.filter(GroupAssessment.risk_status == risk_status)
    items = query.order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc()).all()
    return {
        "items": [serialize_group_assessment(a) for a in items],
        "aiStatus": ai_service.get_status(),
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
    query = db.query(EarlyWarningAlert).options(joinedload(EarlyWarningAlert.group_assessment))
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
            (EarlyWarningAlert.group_name.ilike(like))
            | (EarlyWarningAlert.state_name.ilike(like))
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
    ga = _get_group_assessment(db, payload.group_assessment_id)
    alert = EarlyWarningAlert(
        alert_code=generate_code(db, EarlyWarningAlert, "alert_code", "ALT"),
        group_assessment_id=ga.id,
        district_id=ga.district_id,
        group_name=ga.group_name,
        state_name=ga.state_name,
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
        .options(joinedload(EarlyWarningAlert.group_assessment))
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
    for field in [
        "title",
        "category",
        "target_risk_level",
        "age_group_label",
        "summary",
        "indian_diet_examples",
        "clinical_disclaimer",
        "is_active",
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(guideline, field, val.strip() if isinstance(val, str) else val)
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
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    guidelines_map = {g.id: g for g in db.query(NutritionGuideline).all()}
    plans = (
        db.query(GroupDietPlan)
        .options(joinedload(GroupDietPlan.group_assessment))
        .order_by(GroupDietPlan.created_at.desc())
        .all()
    )
    return {"items": [serialize_diet_plan(p, guidelines_map) for p in plans]}


@router.post("/diet-plans", status_code=status.HTTP_201_CREATED)
def create_admin_diet_plan(
    payload: GroupDietPlanCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ga = _get_group_assessment(db, payload.group_assessment_id)
    guidelines_map = {g.id: g for g in db.query(NutritionGuideline).all()}
    valid_ids = [gid for gid in payload.guideline_ids if gid in guidelines_map]

    if (
        not valid_ids
        and not payload.protein_guidance
        and not payload.micronutrient_guidance
        and not payload.meal_frequency_guidance
        and not payload.custom_notes
    ):
        raise HTTPException(
            status_code=400,
            detail="Please select at least one Community Nutrition Guideline or add notes.",
        )

    plan = GroupDietPlan(
        group_assessment_id=ga.id,
        group_name=ga.group_name,
        guideline_ids=valid_ids,
        protein_guidance=payload.protein_guidance,
        micronutrient_guidance=payload.micronutrient_guidance,
        meal_frequency_guidance=payload.meal_frequency_guidance,
        custom_notes=payload.custom_notes.strip() if payload.custom_notes else None,
        created_by_user_id=current_admin.id,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {"dietPlan": serialize_diet_plan(plan, guidelines_map)}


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
        .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.group_assessment))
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
    ga = _get_group_assessment(db, payload.group_assessment_id)
    ref = SpecialistReferral(
        referral_code=generate_code(db, SpecialistReferral, "referral_code", "REF"),
        group_assessment_id=ga.id,
        specialist_id=payload.specialist_id,
        group_name=ga.group_name,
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
        .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.group_assessment))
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
    assess_query = db.query(GroupAssessment).options(joinedload(GroupAssessment.district))
    alert_query = db.query(EarlyWarningAlert)

    if risk_status and risk_status != "All":
        assess_query = assess_query.filter(GroupAssessment.risk_status == risk_status)
        alert_query = alert_query.filter(EarlyWarningAlert.risk_category == risk_status)
    if date_from:
        assess_query = assess_query.filter(GroupAssessment.assessment_date >= date_from)
        alert_query = alert_query.filter(EarlyWarningAlert.alert_date >= date_from)
    if date_to:
        assess_query = assess_query.filter(GroupAssessment.assessment_date <= date_to)
        alert_query = alert_query.filter(EarlyWarningAlert.alert_date <= date_to)

    assessments = assess_query.order_by(GroupAssessment.assessment_date.desc(), GroupAssessment.id.desc()).all()
    alerts = alert_query.all()

    return {
        "totalDistricts": db.query(District).count(),
        "totalAssessments": len(assessments),
        "totalAlerts": len(alerts),
        "pendingAlerts": sum(1 for a in alerts if a.status == "Pending Review"),
        "assessments": [serialize_group_assessment(a) for a in assessments],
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
        "aiStatus": ai_service.get_status(),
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
    summary = _compute_report_summary(db, payload.risk_status, payload.date_from, payload.date_to)
    report = GeneratedReport(
        report_code=generate_code(db, GeneratedReport, "report_code", "RPT"),
        generated_by_user_id=current_admin.id,
        title=payload.title.strip(),
        filter_risk_status=payload.risk_status or "All",
        date_from=payload.date_from,
        date_to=payload.date_to,
        total_groups_count=summary["totalDistricts"],
        total_assessments_count=summary["totalAssessments"],
        summary_json={
            "totalAlerts": summary["totalAlerts"],
            "pendingAlerts": summary["pendingAlerts"],
        },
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
            "Group Name",
            "State",
            "District",
            "Assessment Date",
            "Stunting (%)",
            "Wasting (%)",
            "Underweight (%)",
            "Risk Status",
            "Model Version",
        ]
    )
    for row in summary["assessments"]:
        writer.writerow(
            [
                row["id"],
                row["groupName"],
                row["stateName"],
                row["districtName"],
                row["assessmentDate"],
                row["stuntingPct"],
                row["wastingPct"],
                row["underweightPct"],
                row["riskStatus"],
                row["modelVersion"],
            ]
        )
    output.seek(0)
    filename = f"nutriguard-group-report-{date.today().isoformat()}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/notifications")
def list_admin_notifications(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    items = (
        db.query(CoordinatorNotification)
        .order_by(CoordinatorNotification.created_at.desc(), CoordinatorNotification.id.desc())
        .all()
    )
    coordinators = (
        db.query(User)
        .filter(User.role == "parent", User.assigned_state.isnot(None), User.assigned_district.isnot(None))
        .all()
    )
    regions = sorted(
        {(c.assigned_state, c.assigned_district) for c in coordinators if c.assigned_state and c.assigned_district}
    )
    return {
        "items": [serialize_notification(n) for n in items],
        "coordinatorRegions": [{"stateName": s, "districtName": d} for s, d in regions],
    }


@router.post("/notifications", status_code=status.HTTP_201_CREATED)
def create_admin_notification(
    payload: CoordinatorNotificationCreateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target_state = payload.target_state.strip() if payload.target_state and payload.target_state.strip() else None
    target_district = payload.target_district.strip() if payload.target_district and payload.target_district.strip() else None
    notif = CoordinatorNotification(
        notification_code=generate_code(db, CoordinatorNotification, "notification_code", "NTF"),
        title=payload.title.strip(),
        message=payload.message.strip(),
        target_state=target_state,
        target_district=target_district,
        priority=payload.priority,
        status="Pending",
        sent_by_user_id=current_admin.id,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return {"notification": serialize_notification(notif)}


@router.delete("/notifications/{notification_code}")
def delete_admin_notification(
    notification_code: str,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(CoordinatorNotification)
        .filter(CoordinatorNotification.notification_code == notification_code)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found.")
    db.delete(notif)
    db.commit()
    return {"message": "Notification deleted."}


@router.patch("/groups/{assessment_code}/status")
def update_group_admin_status(
    assessment_code: str,
    payload: WorkflowStatusUpdateRequest,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ga = _get_group_assessment(db, assessment_code)
    now = datetime.utcnow()
    ga.admin_status = payload.status
    if payload.status == "Received" and not ga.admin_received_at:
        ga.admin_received_at = now
    elif payload.status == "Evaluated":
        if not ga.admin_received_at:
            ga.admin_received_at = now
        ga.admin_evaluated_at = now
    if payload.notes is not None:
        ga.admin_review_notes = payload.notes.strip() or None
    db.commit()
    db.refresh(ga)
    return {"assessment": serialize_group_assessment(ga)}
