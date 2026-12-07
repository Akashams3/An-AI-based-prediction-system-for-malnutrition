from datetime import date, datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth & Profile ----------
class ParentRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=30)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserProfileUpdateRequest(BaseModel):
    fullName: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    title: Optional[str] = Field(default=None, max_length=120)
    facility: Optional[str] = Field(default=None, max_length=180)
    email: Optional[EmailStr] = None


class UserResponse(BaseModel):
    id: str
    dbId: int
    fullName: str
    email: str
    phone: Optional[str] = None
    role: Literal["parent", "admin"]
    title: Optional[str] = None
    facility: Optional[str] = None


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class UserPreferencesSchema(BaseModel):
    highRiskAlerts: bool = True
    moderateRiskFollowup: bool = True
    dailySummaryDigest: bool = False
    compactTables: bool = False
    recordsPerPage: int = Field(default=10, ge=5, le=100)


# ---------- Children ----------
class ChildUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    dob: Optional[date] = None
    ageMonths: Optional[int] = Field(default=None, ge=0, le=216)
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    heightCm: Optional[float] = Field(default=None, ge=30, le=220)
    weightKg: Optional[float] = Field(default=None, ge=1, le=150)
    muacCm: Optional[float] = Field(default=None, ge=5, le=50)
    guardianName: Optional[str] = Field(default=None, max_length=150)
    guardianPhone: Optional[str] = Field(default=None, max_length=30)
    regionOrWard: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = None


# ---------- Assessments ----------
class AssessmentCreateRequest(BaseModel):
    child_id: str
    height_cm: float = Field(..., ge=30, le=220)
    weight_kg: float = Field(..., ge=1, le=150)
    muac_cm: Optional[float] = Field(default=None, ge=5, le=50)
    notes: Optional[str] = None
    assessment_date: Optional[date] = None


# ---------- Early Warning Alerts ----------
class AlertCreateRequest(BaseModel):
    child_id: str
    assessment_id: Optional[str] = None
    risk_category: Literal["Low Risk", "Moderate Risk", "High Risk"]
    reason: str = Field(..., min_length=5, max_length=2000)
    recommended_action: Optional[str] = Field(default=None, max_length=2000)
    alert_date: Optional[date] = None


class AlertReviewRequest(BaseModel):
    status: Literal["Pending Review", "Reviewed", "Resolved"] = "Reviewed"
    review_notes: Optional[str] = None


# ---------- Nutrition Guidelines & Child Diet Plans ----------
class NutritionGuidelineCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    category: str = Field(..., min_length=2, max_length=80)
    target_risk_level: Literal["All", "Low Risk", "Moderate Risk", "High Risk"] = "All"
    age_group_label: str = Field(default="All Ages", max_length=80)
    summary: str = Field(..., min_length=5)
    indian_diet_examples: str = Field(..., min_length=3)
    clinical_disclaimer: str = Field(
        default="Supportive nutrition guidance only; does not replace individualized pediatric medical advice."
    )


class NutritionGuidelineUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=150)
    category: Optional[str] = Field(default=None, min_length=2, max_length=80)
    target_risk_level: Optional[Literal["All", "Low Risk", "Moderate Risk", "High Risk"]] = None
    age_group_label: Optional[str] = Field(default=None, max_length=80)
    summary: Optional[str] = None
    indian_diet_examples: Optional[str] = None
    clinical_disclaimer: Optional[str] = None
    is_active: Optional[bool] = None


class ChildDietPlanCreateRequest(BaseModel):
    child_id: str
    assessment_id: Optional[str] = None
    protein_guidance: Optional[str] = None
    micronutrient_guidance: Optional[str] = None
    meal_frequency_guidance: Optional[str] = None
    custom_notes: Optional[str] = None


# ---------- Specialists & Referrals ----------
class SpecialistCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    specialty: str = Field(..., min_length=2, max_length=120)
    facility_name: str = Field(..., min_length=2, max_length=180)
    phone: Optional[str] = Field(default=None, max_length=40)
    email: Optional[EmailStr] = None
    address: Optional[str] = Field(default=None, max_length=255)
    availability: Optional[str] = Field(default=None, max_length=120)


class ReferralCreateRequest(BaseModel):
    child_id: str
    assessment_id: Optional[str] = None
    specialist_id: Optional[int] = None
    priority: Literal["Routine", "Priority", "Urgent"] = "Routine"
    reason: str = Field(..., min_length=5)
    recommended_timeframe: Optional[str] = Field(default=None, max_length=120)


class ReferralStatusUpdateRequest(BaseModel):
    status: Literal["Pending", "Scheduled", "Completed", "Cancelled"]


# ---------- Reports ----------
class ReportGenerateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=180)
    risk_status: Optional[str] = None
    date_from: Optional[date] = None
    date_to: Optional[date] = None


# ---------- AI Integration Hook Payload (Used later when AI is connected) ----------
class AIRiskPredictionInput(BaseModel):
    wfa_z_score: Optional[float] = None
    hfa_z_score: Optional[float] = None
    wfh_z_score: Optional[float] = None
    baz_z_score: Optional[float] = None
    wfa_status: Optional[str] = None
    hfa_status: Optional[str] = None
    wfh_status: Optional[str] = None
    baz_status: Optional[str] = None
    predicted_risk_category: Literal["Low Risk", "Moderate Risk", "High Risk"]
    confidence_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    contributing_factors: Optional[list[str]] = None
    explanation: Optional[str] = None
    recommended_followup_window: Optional[str] = None
    model_version: str = Field(default="external-ai-v1", max_length=60)
    raw_ai_payload: Optional[dict[str, Any]] = None
    alert_reason: Optional[str] = None
    recommended_action: Optional[str] = None
    diet_plan: Optional[dict[str, Optional[str]]] = None
    predicted_at: Optional[datetime] = None
