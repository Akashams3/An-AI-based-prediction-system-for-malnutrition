from datetime import datetime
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
    UserPreference,
)


def _float_or_none(val):
    return float(val) if val is not None else None


def _iso_date(val):
    return val.isoformat() if val else None


def _iso_datetime(val):
    return val.isoformat() if val else None


def serialize_user(user: User) -> dict:
    return {
        "id": user.user_code,
        "dbId": user.id,
        "fullName": user.full_name,
        "email": user.email,
        "phone": user.phone or "",
        "role": user.role,
        "title": user.title or "",
        "facility": user.facility or "",
        "createdAt": _iso_datetime(user.created_at),
    }


def serialize_preferences(prefs: UserPreference) -> dict:
    return {
        "highRiskAlerts": bool(prefs.high_risk_alerts),
        "moderateRiskFollowup": bool(prefs.moderate_risk_followup),
        "dailySummaryDigest": bool(prefs.daily_summary_digest),
        "compactTables": bool(prefs.compact_tables),
        "recordsPerPage": str(prefs.records_per_page),
    }


def format_age_display(age_months: int | None, dob) -> str:
    if age_months is not None:
        return f"{age_months} months"
    if dob is not None:
        return f"DOB: {dob.isoformat()}"
    return "Age recorded"


def serialize_prediction(pred: RiskPrediction | None) -> dict | None:
    if not pred:
        return None
    return {
        "id": pred.id,
        "wfaZScore": _float_or_none(pred.wfa_z_score),
        "hfaZScore": _float_or_none(pred.hfa_z_score),
        "wfhZScore": _float_or_none(pred.wfh_z_score),
        "bazZScore": _float_or_none(pred.baz_z_score),
        "wfaStatus": pred.wfa_status,
        "hfaStatus": pred.hfa_status,
        "wfhStatus": pred.wfh_status,
        "bazStatus": pred.baz_status,
        "predictedRiskCategory": pred.predicted_risk_category,
        "confidenceScore": _float_or_none(pred.confidence_score),
        "contributingFactors": pred.contributing_factors or [],
        "explanation": pred.explanation,
        "recommendedFollowupWindow": pred.recommended_followup_window,
        "modelVersion": pred.model_version,
        "predictedAt": _iso_datetime(pred.predicted_at),
    }


def serialize_child(child: Child) -> dict:
    return {
        "id": child.child_code,
        "dbId": child.id,
        "parentId": child.parent.user_code if child.parent else None,
        "parentEmail": child.parent.email if child.parent else None,
        "name": child.full_name,
        "dob": _iso_date(child.date_of_birth),
        "ageMonths": child.age_months,
        "ageDisplay": format_age_display(child.age_months, child.date_of_birth),
        "gender": child.gender,
        "guardianName": child.guardian_name or (child.parent.full_name if child.parent else ""),
        "guardianPhone": child.guardian_phone or (child.parent.phone if child.parent else ""),
        "regionOrWard": child.region_or_ward or "",
        "photoUrl": child.photo_path,
        "heightCm": _float_or_none(child.latest_height_cm),
        "weightKg": _float_or_none(child.latest_weight_kg),
        "muacCm": _float_or_none(child.latest_muac_cm),
        "riskStatus": child.latest_risk_status,
        "latestAssessmentDate": _iso_date(child.latest_assessment_date),
        "lastUpdated": _iso_date(child.latest_assessment_date)
        or (child.updated_at.date().isoformat() if child.updated_at else None),
        "notes": child.notes or "",
        "createdAt": _iso_datetime(child.created_at),
    }


def serialize_assessment(assessment: Assessment) -> dict:
    child = assessment.child
    return {
        "id": assessment.assessment_code,
        "dbId": assessment.id,
        "childId": child.child_code if child else None,
        "childName": child.full_name if child else None,
        "ageMonths": assessment.age_months_at_assessment if assessment.age_months_at_assessment is not None else (child.age_months if child else None),
        "gender": child.gender if child else None,
        "assessmentDate": _iso_date(assessment.assessment_date),
        "heightCm": _float_or_none(assessment.height_cm),
        "weightKg": _float_or_none(assessment.weight_kg),
        "muacCm": _float_or_none(assessment.muac_cm),
        "notes": assessment.caregiver_notes or "",
        "photoUrl": assessment.photo_path or (child.photo_path if child else None),
        "aiStatus": assessment.ai_status,
        "riskStatus": assessment.risk_status,
        "statusLabel": (
            "Pending AI Analysis"
            if assessment.ai_status == "pending_ai"
            else assessment.risk_status
        ),
        "prediction": serialize_prediction(assessment.prediction),
        "createdAt": _iso_datetime(assessment.created_at),
    }


def serialize_alert(alert: EarlyWarningAlert) -> dict:
    child = alert.child
    return {
        "id": alert.alert_code,
        "dbId": alert.id,
        "childId": child.child_code if child else None,
        "childName": child.full_name if child else None,
        "alertDate": _iso_date(alert.alert_date),
        "riskCategory": alert.risk_category,
        "reason": alert.reason,
        "recommendedAction": alert.recommended_action or "",
        "status": alert.status,
        "reviewedAt": _iso_datetime(alert.reviewed_at),
        "reviewNotes": alert.review_notes or "",
        "createdAt": _iso_datetime(alert.created_at),
    }


def serialize_guideline(g: NutritionGuideline) -> dict:
    return {
        "id": g.id,
        "title": g.title,
        "category": g.category,
        "targetRiskLevel": g.target_risk_level,
        "ageGroupLabel": g.age_group_label,
        "summary": g.summary,
        "indianDietExamples": g.indian_diet_examples,
        "clinicalDisclaimer": g.clinical_disclaimer,
        "isActive": bool(g.is_active),
        "updatedAt": _iso_datetime(g.updated_at),
    }


def serialize_diet_plan(plan: ChildDietPlan) -> dict:
    child = plan.child
    return {
        "id": plan.id,
        "childId": child.child_code if child else None,
        "childName": child.full_name if child else None,
        "source": plan.source,
        "proteinGuidance": plan.protein_guidance or "",
        "micronutrientGuidance": plan.micronutrient_guidance or "",
        "mealFrequencyGuidance": plan.meal_frequency_guidance or "",
        "customNotes": plan.custom_notes or "",
        "createdAt": _iso_datetime(plan.created_at),
    }


def serialize_specialist(s: Specialist) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "specialty": s.specialty,
        "facilityName": s.facility_name,
        "phone": s.phone or "",
        "email": s.email or "",
        "address": s.address or "",
        "availability": s.availability or "",
        "isActive": bool(s.is_active),
    }


def serialize_referral(r: SpecialistReferral) -> dict:
    return {
        "id": r.referral_code,
        "dbId": r.id,
        "childId": r.child.child_code if r.child else None,
        "childName": r.child.full_name if r.child else None,
        "specialist": serialize_specialist(r.specialist) if r.specialist else None,
        "priority": r.priority,
        "reason": r.reason,
        "recommendedTimeframe": r.recommended_timeframe or "",
        "status": r.status,
        "createdAt": _iso_datetime(r.created_at),
    }


def serialize_report(rep: GeneratedReport) -> dict:
    return {
        "id": rep.report_code,
        "dbId": rep.id,
        "title": rep.title,
        "filterRiskStatus": rep.filter_risk_status or "All",
        "dateFrom": _iso_date(rep.date_from),
        "dateTo": _iso_date(rep.date_to),
        "totalChildrenCount": rep.total_children_count,
        "totalAssessmentsCount": rep.total_assessments_count,
        "summary": rep.summary_json or {},
        "createdAt": _iso_datetime(rep.created_at),
    }
