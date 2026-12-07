"""
Pluggable AI Integration Stub for NutriGuard AI.

IMPORTANT:
The AI inference / WHO Z-score ML model is intentionally NOT implemented here.
Configure AI_ENABLED=true and AI_PROVIDER_URL in backend/.env (or plug your model
into `run_ai_inference` / push results via `POST /api/ai/assessments/{code}/result`)
when ready to enable automated screening inference.
"""

from datetime import date, datetime
from sqlalchemy.orm import Session
from app.config import settings
from app.models import (
    Assessment,
    Child,
    ChildDietPlan,
    EarlyWarningAlert,
    RiskPrediction,
)
from app.schemas import AIRiskPredictionInput
from app.services.code_generator import generate_code


class AIAnalysisService:
    """Stub boundary separating database/CRUD workflows from future AI model inference."""

    @property
    def is_configured(self) -> bool:
        return bool(settings.AI_ENABLED and settings.AI_PROVIDER_URL.strip())

    def get_status(self, db: Session) -> dict:
        pending_count = (
            db.query(Assessment).filter(Assessment.ai_status == "pending_ai").count()
        )
        completed_count = (
            db.query(Assessment).filter(Assessment.ai_status == "completed").count()
        )
        return {
            "aiConfigured": self.is_configured,
            "aiEnabledFlag": settings.AI_ENABLED,
            "providerUrlConfigured": bool(settings.AI_PROVIDER_URL.strip()),
            "pendingAssessmentsCount": pending_count,
            "completedAssessmentsCount": completed_count,
            "message": (
                "AI service is connected and active."
                if self.is_configured
                else "AI module is not configured yet. Assessments are stored in MySQL with status 'Pending AI' until your AI model is connected."
            ),
        }

    def trigger_assessment_analysis(self, assessment: Assessment) -> dict:
        """
        Called after saving an assessment in MySQL.
        When AI is not configured, leaves assessment in `pending_ai` state without
        fabricating WHO Z-scores or ML risk predictions.
        """
        if not self.is_configured:
            return {
                "aiConfigured": False,
                "aiStatus": "pending_ai",
                "riskStatus": "Pending AI",
                "message": "AI module is not configured yet. Assessment saved and queued for future AI analysis.",
            }

        # Future hook: dispatch HTTP/local ML inference call here once configured.
        return {
            "aiConfigured": True,
            "aiStatus": assessment.ai_status,
            "riskStatus": assessment.risk_status,
            "message": "Dispatched to configured AI provider.",
        }

    def apply_prediction_result(
        self,
        db: Session,
        assessment: Assessment,
        payload: AIRiskPredictionInput,
    ) -> RiskPrediction:
        """
        Persists externally or locally computed AI WHO Z-scores and risk classification
        into MySQL, updating the child record and raising early warning alerts if needed.
        """
        child: Child = assessment.child
        predicted_at = payload.predicted_at or datetime.utcnow()

        prediction = (
            db.query(RiskPrediction)
            .filter(RiskPrediction.assessment_id == assessment.id)
            .first()
        )
        if not prediction:
            prediction = RiskPrediction(
                assessment_id=assessment.id,
                child_id=child.id,
            )
            db.add(prediction)

        prediction.wfa_z_score = payload.wfa_z_score
        prediction.hfa_z_score = payload.hfa_z_score
        prediction.wfh_z_score = payload.wfh_z_score
        prediction.baz_z_score = payload.baz_z_score
        prediction.wfa_status = payload.wfa_status
        prediction.hfa_status = payload.hfa_status
        prediction.wfh_status = payload.wfh_status
        prediction.baz_status = payload.baz_status
        prediction.predicted_risk_category = payload.predicted_risk_category
        prediction.confidence_score = payload.confidence_score
        prediction.contributing_factors = payload.contributing_factors
        prediction.explanation = payload.explanation
        prediction.recommended_followup_window = payload.recommended_followup_window
        prediction.model_version = payload.model_version
        prediction.raw_ai_payload = payload.raw_ai_payload
        prediction.predicted_at = predicted_at

        assessment.ai_status = "completed"
        assessment.risk_status = payload.predicted_risk_category

        child.latest_risk_status = payload.predicted_risk_category
        child.latest_assessment_date = assessment.assessment_date

        if payload.predicted_risk_category in ("Moderate Risk", "High Risk"):
            alert_exists = (
                db.query(EarlyWarningAlert)
                .filter(EarlyWarningAlert.assessment_id == assessment.id)
                .first()
            )
            if not alert_exists:
                alert = EarlyWarningAlert(
                    alert_code=generate_code(db, EarlyWarningAlert, "alert_code", "ALT"),
                    child_id=child.id,
                    assessment_id=assessment.id,
                    alert_date=date.today(),
                    risk_category=payload.predicted_risk_category,
                    reason=payload.alert_reason
                    or payload.explanation
                    or f"{payload.predicted_risk_category} identified by {payload.model_version}.",
                    recommended_action=payload.recommended_action
                    or (
                        "Schedule immediate pediatric clinical evaluation."
                        if payload.predicted_risk_category == "High Risk"
                        else "Schedule 14-day nutritional follow-up check."
                    ),
                    status="Pending Review",
                )
                db.add(alert)

        if payload.diet_plan:
            diet = ChildDietPlan(
                child_id=child.id,
                assessment_id=assessment.id,
                source="ai",
                protein_guidance=payload.diet_plan.get("protein_guidance"),
                micronutrient_guidance=payload.diet_plan.get("micronutrient_guidance"),
                meal_frequency_guidance=payload.diet_plan.get("meal_frequency_guidance"),
                custom_notes=payload.diet_plan.get("custom_notes"),
            )
            db.add(diet)

        db.commit()
        db.refresh(prediction)
        return prediction


ai_service = AIAnalysisService()
