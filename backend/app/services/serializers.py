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
        "stateName": user.assigned_state or "",
        "districtName": user.assigned_district or "",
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


def serialize_district(d: District, include_indicators: bool = False) -> dict:
    data = {
        "id": d.district_code,
        "dbId": d.id,
        "districtName": d.district_name,
        "stateName": d.state_name,
        "baselineStuntingPct": _float_or_none(d.baseline_stunting_pct),
        "baselineWastingPct": _float_or_none(d.baseline_wasting_pct),
        "baselineUnderweightPct": _float_or_none(d.baseline_underweight_pct),
        "riskStatus": d.latest_risk_status,
    }
    if include_indicators:
        data["indicators"] = d.indicators_json or {}
    return data


def serialize_group_assessment(ga: GroupAssessment, include_indicators: bool = False) -> dict:
    data = {
        "id": ga.assessment_code,
        "dbId": ga.id,
        "districtCode": ga.district.district_code if ga.district else None,
        "groupName": ga.group_name,
        "stateName": ga.state_name,
        "districtName": ga.district_name,
        "assessmentDate": _iso_date(ga.assessment_date),
        "sampleHouseholds": ga.sample_households,
        "stuntingPct": _float_or_none(ga.stunting_pct),
        "wastingPct": _float_or_none(ga.wasting_pct),
        "underweightPct": _float_or_none(ga.underweight_pct),
        "riskStatus": ga.risk_status,
        "modelVersion": ga.model_version,
        "contributingFactors": ga.contributing_factors or [],
        "explanation": ga.explanation or "",
        "recommendedFollowup": ga.recommended_followup or "",
        "notes": ga.notes or "",
        "adminStatus": ga.admin_status or "Pending",
        "adminReceivedAt": _iso_datetime(ga.admin_received_at),
        "adminEvaluatedAt": _iso_datetime(ga.admin_evaluated_at),
        "adminReviewNotes": ga.admin_review_notes or "",
        "createdAt": _iso_datetime(ga.created_at),
    }
    if include_indicators:
        data["indicators"] = ga.input_indicators_json or {}
    return data


def serialize_alert(alert: EarlyWarningAlert) -> dict:
    return {
        "id": alert.alert_code,
        "dbId": alert.id,
        "groupAssessmentId": alert.group_assessment.assessment_code if alert.group_assessment else None,
        "groupName": alert.group_name,
        "stateName": alert.state_name or "",
        "alertDate": _iso_date(alert.alert_date),
        "riskCategory": alert.risk_category,
        "reason": alert.reason,
        "recommendedAction": alert.recommended_action or "",
        "status": alert.status,
        "coordinatorStatus": alert.coordinator_status or "Pending",
        "coordinatorReceivedAt": _iso_datetime(alert.coordinator_received_at),
        "coordinatorEvaluatedAt": _iso_datetime(alert.coordinator_evaluated_at),
        "coordinatorNotes": alert.coordinator_notes or "",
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


def serialize_diet_plan(plan: GroupDietPlan, guidelines_map: dict[int, NutritionGuideline] | None = None) -> dict:
    selected_guidelines = []
    if plan.guideline_ids and guidelines_map:
        for gid in plan.guideline_ids:
            g = guidelines_map.get(gid)
            if g:
                selected_guidelines.append(serialize_guideline(g))

    return {
        "id": plan.id,
        "groupAssessmentId": plan.group_assessment.assessment_code if plan.group_assessment else None,
        "groupName": plan.group_name,
        "guidelineIds": plan.guideline_ids or [],
        "selectedGuidelines": selected_guidelines,
        "proteinGuidance": plan.protein_guidance or "",
        "micronutrientGuidance": plan.micronutrient_guidance or "",
        "mealFrequencyGuidance": plan.meal_frequency_guidance or "",
        "customNotes": plan.custom_notes or "",
        "coordinatorStatus": plan.coordinator_status or "Pending",
        "coordinatorReceivedAt": _iso_datetime(plan.coordinator_received_at),
        "coordinatorEvaluatedAt": _iso_datetime(plan.coordinator_evaluated_at),
        "coordinatorNotes": plan.coordinator_notes or "",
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
        "groupAssessmentId": r.group_assessment.assessment_code if r.group_assessment else None,
        "groupName": r.group_name,
        "specialist": serialize_specialist(r.specialist) if r.specialist else None,
        "priority": r.priority,
        "reason": r.reason,
        "recommendedTimeframe": r.recommended_timeframe or "",
        "status": r.status,
        "coordinatorStatus": r.coordinator_status or "Pending",
        "coordinatorReceivedAt": _iso_datetime(r.coordinator_received_at),
        "coordinatorEvaluatedAt": _iso_datetime(r.coordinator_evaluated_at),
        "coordinatorNotes": r.coordinator_notes or "",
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
        "totalGroupsCount": rep.total_groups_count,
        "totalAssessmentsCount": rep.total_assessments_count,
        "summary": rep.summary_json or {},
        "createdAt": _iso_datetime(rep.created_at),
    }


def serialize_notification(n: CoordinatorNotification) -> dict:
    return {
        "id": n.notification_code,
        "dbId": n.id,
        "title": n.title,
        "message": n.message,
        "targetState": n.target_state or "All States",
        "targetDistrict": n.target_district or "All Districts",
        "isGlobal": not n.target_state and not n.target_district,
        "priority": n.priority,
        "status": n.status,
        "reportedAssessmentCode": n.reported_assessment_code or "",
        "coordinatorReply": n.coordinator_reply or "",
        "reportedAt": _iso_datetime(n.reported_at),
        "createdAt": _iso_datetime(n.created_at),
    }
