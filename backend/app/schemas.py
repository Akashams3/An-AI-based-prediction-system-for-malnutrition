from datetime import date
from typing import Any, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth & Profile ----------
class ParentRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=30)
    password: str = Field(..., min_length=6, max_length=128)
    state_name: str = Field(..., min_length=2, max_length=150)
    district_name: str = Field(..., min_length=2, max_length=150)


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
    stateName: Optional[str] = None
    districtName: Optional[str] = None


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


# ---------- Group / District Assessments ----------
class GroupPredictionRequest(BaseModel):
    district_code: Optional[str] = None
    group_name: str = Field(..., min_length=2, max_length=180)
    state_name: str = Field(default="Custom Region", max_length=150)
    district_name: str = Field(default="Custom Group", max_length=150)
    assessment_date: Optional[date] = None
    indicators: dict[str, Any] = Field(default_factory=dict)
    notes: Optional[str] = None


# ---------- Early Warning Alerts ----------
class AlertCreateRequest(BaseModel):
    group_assessment_id: str
    risk_category: Literal["Low Risk", "Moderate Risk", "High Risk"]
    reason: str = Field(..., min_length=5, max_length=2000)
    recommended_action: Optional[str] = Field(default=None, max_length=2000)
    alert_date: Optional[date] = None


class AlertReviewRequest(BaseModel):
    status: Literal["Pending Review", "Reviewed", "Resolved"] = "Reviewed"
    review_notes: Optional[str] = None


# ---------- Nutrition Guidelines & Group Intervention Plans ----------
class NutritionGuidelineCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    category: str = Field(..., min_length=2, max_length=80)
    target_risk_level: Literal["All", "Low Risk", "Moderate Risk", "High Risk"] = "All"
    age_group_label: str = Field(default="Under-5 Community", max_length=80)
    summary: str = Field(..., min_length=5)
    indian_diet_examples: str = Field(..., min_length=3)
    clinical_disclaimer: str = Field(
        default="Community nutrition guidance only; coordinate severe cases with district pediatricians."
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


class GroupDietPlanCreateRequest(BaseModel):
    group_assessment_id: str
    guideline_ids: list[int] = Field(default_factory=list)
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
    group_assessment_id: str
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


class CoordinatorNotificationCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    message: str = Field(min_length=2)
    target_state: Optional[str] = Field(default=None, max_length=120)
    target_district: Optional[str] = Field(default=None, max_length=120)
    priority: Literal["Normal", "High", "Urgent"] = "Normal"


class CoordinatorNotificationReportRequest(BaseModel):
    reported_assessment_code: Optional[str] = Field(default=None, max_length=24)
    coordinator_reply: Optional[str] = None


class WorkflowStatusUpdateRequest(BaseModel):
    status: Literal["Received", "Evaluated"]
    notes: Optional[str] = None
