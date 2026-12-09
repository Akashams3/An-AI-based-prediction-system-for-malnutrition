from datetime import datetime, date
from decimal import Decimal
from typing import Optional, Any
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(191), unique=True, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(
        Enum("parent", "admin", name="user_role_enum"), nullable=False, default="parent"
    )
    title: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    facility: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    assigned_state: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    assigned_district: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    preferences: Mapped[Optional["UserPreference"]] = relationship(
        "UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    high_risk_alerts: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    moderate_risk_followup: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    daily_summary_digest: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    compact_tables: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    records_per_page: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    user: Mapped["User"] = relationship("User", back_populates="preferences")


class RevokedToken(Base):
    __tablename__ = "revoked_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    jti: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    revoked_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())


class District(Base):
    __tablename__ = "districts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    district_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    district_name: Mapped[str] = mapped_column(String(150), nullable=False)
    state_name: Mapped[str] = mapped_column(String(150), nullable=False)
    baseline_stunting_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    baseline_wasting_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    baseline_underweight_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    latest_risk_status: Mapped[str] = mapped_column(
        Enum("Low Risk", "Moderate Risk", "High Risk", name="district_risk_enum"),
        nullable=False,
        default="Low Risk",
    )
    indicators_json: Mapped[Any] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    assessments: Mapped[list["GroupAssessment"]] = relationship(
        "GroupAssessment", back_populates="district"
    )


class GroupAssessment(Base):
    __tablename__ = "group_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assessment_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    district_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("districts.id", ondelete="SET NULL"), nullable=True
    )
    submitted_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    group_name: Mapped[str] = mapped_column(String(180), nullable=False)
    state_name: Mapped[str] = mapped_column(String(150), nullable=False)
    district_name: Mapped[str] = mapped_column(String(150), nullable=False)
    assessment_date: Mapped[date] = mapped_column(Date, nullable=False)
    sample_households: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    stunting_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    wasting_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    underweight_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    risk_status: Mapped[str] = mapped_column(
        Enum("Low Risk", "Moderate Risk", "High Risk", name="group_risk_enum"),
        nullable=False,
    )
    model_version: Mapped[str] = mapped_column(
        String(80), nullable=False, default="Prediction_AI-NFHS5-v1"
    )
    contributing_factors: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    explanation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommended_followup: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    input_indicators_json: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    admin_status: Mapped[str] = mapped_column(
        Enum("Pending", "Received", "Evaluated", name="assess_admin_status_enum"),
        nullable=False,
        default="Pending",
    )
    admin_received_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    admin_evaluated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    admin_review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    district: Mapped[Optional["District"]] = relationship("District", back_populates="assessments")
    alerts: Mapped[list["EarlyWarningAlert"]] = relationship(
        "EarlyWarningAlert", back_populates="group_assessment", cascade="all, delete-orphan"
    )
    diet_plans: Mapped[list["GroupDietPlan"]] = relationship(
        "GroupDietPlan", back_populates="group_assessment", cascade="all, delete-orphan"
    )
    referrals: Mapped[list["SpecialistReferral"]] = relationship(
        "SpecialistReferral", back_populates="group_assessment", cascade="all, delete-orphan"
    )


class EarlyWarningAlert(Base):
    __tablename__ = "early_warning_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    alert_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    group_assessment_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("group_assessments.id", ondelete="CASCADE"), nullable=True
    )
    district_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("districts.id", ondelete="SET NULL"), nullable=True
    )
    group_name: Mapped[str] = mapped_column(String(180), nullable=False)
    state_name: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    alert_date: Mapped[date] = mapped_column(Date, nullable=False)
    risk_category: Mapped[str] = mapped_column(
        Enum("Low Risk", "Moderate Risk", "High Risk", name="alert_risk_enum"), nullable=False
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        Enum("Pending Review", "Reviewed", "Resolved", name="alert_status_enum"),
        nullable=False,
        default="Pending Review",
    )
    reviewed_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    coordinator_status: Mapped[str] = mapped_column(
        Enum("Pending", "Received", "Evaluated", name="alert_coord_status_enum"),
        nullable=False,
        default="Pending",
    )
    coordinator_received_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    coordinator_evaluated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    coordinator_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    group_assessment: Mapped[Optional["GroupAssessment"]] = relationship(
        "GroupAssessment", back_populates="alerts"
    )


class NutritionGuideline(Base):
    __tablename__ = "nutrition_guidelines"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    target_risk_level: Mapped[str] = mapped_column(
        Enum("All", "Low Risk", "Moderate Risk", "High Risk", name="guideline_risk_enum"),
        nullable=False,
        default="All",
    )
    age_group_label: Mapped[str] = mapped_column(String(80), nullable=False, default="Under-5 Community")
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    indian_diet_examples: Mapped[str] = mapped_column(Text, nullable=False)
    clinical_disclaimer: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )


class GroupDietPlan(Base):
    __tablename__ = "group_diet_plans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    group_assessment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("group_assessments.id", ondelete="CASCADE"), nullable=False
    )
    group_name: Mapped[str] = mapped_column(String(180), nullable=False)
    guideline_ids: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    protein_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    micronutrient_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    meal_frequency_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    custom_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    coordinator_status: Mapped[str] = mapped_column(
        Enum("Pending", "Received", "Evaluated", name="diet_coord_status_enum"),
        nullable=False,
        default="Pending",
    )
    coordinator_received_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    coordinator_evaluated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    coordinator_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    group_assessment: Mapped["GroupAssessment"] = relationship(
        "GroupAssessment", back_populates="diet_plans"
    )


class Specialist(Base):
    __tablename__ = "specialists"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    specialty: Mapped[str] = mapped_column(String(120), nullable=False)
    facility_name: Mapped[str] = mapped_column(String(180), nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(191), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    availability: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())


class SpecialistReferral(Base):
    __tablename__ = "specialist_referrals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    referral_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    group_assessment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("group_assessments.id", ondelete="CASCADE"), nullable=False
    )
    specialist_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("specialists.id", ondelete="SET NULL"), nullable=True
    )
    group_name: Mapped[str] = mapped_column(String(180), nullable=False)
    priority: Mapped[str] = mapped_column(
        Enum("Routine", "Priority", "Urgent", name="referral_priority_enum"),
        nullable=False,
        default="Routine",
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_timeframe: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(
        Enum("Pending", "Scheduled", "Completed", "Cancelled", name="referral_status_enum"),
        nullable=False,
        default="Pending",
    )
    referred_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    coordinator_status: Mapped[str] = mapped_column(
        Enum("Pending", "Received", "Evaluated", name="ref_coord_status_enum"),
        nullable=False,
        default="Pending",
    )
    coordinator_received_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    coordinator_evaluated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    coordinator_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    group_assessment: Mapped["GroupAssessment"] = relationship(
        "GroupAssessment", back_populates="referrals"
    )
    specialist: Mapped[Optional["Specialist"]] = relationship("Specialist")


class PortalConfig(Base):
    __tablename__ = "portal_config"

    config_key: Mapped[str] = mapped_column(String(80), primary_key=True)
    config_value: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )


class GeneratedReport(Base):
    __tablename__ = "generated_reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    report_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    generated_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    filter_risk_status: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    date_from: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    date_to: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    total_groups_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_assessments_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    summary_json: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())


class CoordinatorNotification(Base):
    __tablename__ = "coordinator_notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    notification_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    target_state: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    target_district: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    priority: Mapped[str] = mapped_column(
        Enum("Normal", "High", "Urgent", name="notif_priority_enum"),
        nullable=False,
        default="Normal",
    )
    status: Mapped[str] = mapped_column(
        Enum("Pending", "Received", "Evaluated", "Reported", name="notif_status_enum"),
        nullable=False,
        default="Pending",
    )
    sent_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    reported_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    reported_assessment_code: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    coordinator_reply: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reported_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
