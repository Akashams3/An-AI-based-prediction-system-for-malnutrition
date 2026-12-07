from datetime import datetime, date
from decimal import Decimal
from typing import Optional, Any
from sqlalchemy import (
    BigInteger,
    Boolean,
    Column,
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
    role: Mapped[str] = mapped_column(Enum("parent", "admin", name="user_role_enum"), nullable=False, default="parent")
    title: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    facility: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    preferences: Mapped[Optional["UserPreference"]] = relationship(
        "UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    children: Mapped[list["Child"]] = relationship(
        "Child", back_populates="parent", foreign_keys="Child.parent_id"
    )


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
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


class Child(Base):
    __tablename__ = "children"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    child_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    parent_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    registered_by_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    date_of_birth: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    age_months: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    gender: Mapped[str] = mapped_column(Enum("Male", "Female", "Other", name="gender_enum"), nullable=False)
    guardian_name: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    guardian_phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    region_or_ward: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    photo_path: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    latest_height_cm: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    latest_weight_kg: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    latest_muac_cm: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    latest_risk_status: Mapped[str] = mapped_column(
        Enum("Pending AI", "Low Risk", "Moderate Risk", "High Risk", name="risk_status_enum"),
        nullable=False,
        default="Pending AI",
    )
    latest_assessment_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    parent: Mapped[Optional["User"]] = relationship("User", back_populates="children", foreign_keys=[parent_id])
    assessments: Mapped[list["Assessment"]] = relationship(
        "Assessment", back_populates="child", cascade="all, delete-orphan", order_by="Assessment.assessment_date.desc(), Assessment.id.desc()"
    )
    alerts: Mapped[list["EarlyWarningAlert"]] = relationship(
        "EarlyWarningAlert", back_populates="child", cascade="all, delete-orphan", order_by="EarlyWarningAlert.alert_date.desc(), EarlyWarningAlert.id.desc()"
    )
    diet_plans: Mapped[list["ChildDietPlan"]] = relationship(
        "ChildDietPlan", back_populates="child", cascade="all, delete-orphan", order_by="ChildDietPlan.created_at.desc()"
    )
    referrals: Mapped[list["SpecialistReferral"]] = relationship(
        "SpecialistReferral", back_populates="child", cascade="all, delete-orphan", order_by="SpecialistReferral.created_at.desc()"
    )


class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assessment_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    child_id: Mapped[int] = mapped_column(Integer, ForeignKey("children.id", ondelete="CASCADE"), nullable=False)
    submitted_by_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    assessment_date: Mapped[date] = mapped_column(Date, nullable=False)
    age_months_at_assessment: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    height_cm: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    weight_kg: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)
    muac_cm: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    caregiver_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    photo_path: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    ai_status: Mapped[str] = mapped_column(
        Enum("pending_ai", "completed", "failed", name="ai_status_enum"),
        nullable=False,
        default="pending_ai",
    )
    risk_status: Mapped[str] = mapped_column(
        Enum("Pending AI", "Low Risk", "Moderate Risk", "High Risk", name="assessment_risk_enum"),
        nullable=False,
        default="Pending AI",
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    child: Mapped["Child"] = relationship("Child", back_populates="assessments")
    prediction: Mapped[Optional["RiskPrediction"]] = relationship(
        "RiskPrediction", back_populates="assessment", uselist=False, cascade="all, delete-orphan"
    )


class RiskPrediction(Base):
    __tablename__ = "risk_predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assessment_id: Mapped[int] = mapped_column(Integer, ForeignKey("assessments.id", ondelete="CASCADE"), unique=True, nullable=False)
    child_id: Mapped[int] = mapped_column(Integer, ForeignKey("children.id", ondelete="CASCADE"), nullable=False)
    wfa_z_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3), nullable=True)
    hfa_z_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3), nullable=True)
    wfh_z_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3), nullable=True)
    baz_z_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3), nullable=True)
    wfa_status: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    hfa_status: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    wfh_status: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    baz_status: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    predicted_risk_category: Mapped[Optional[str]] = mapped_column(
        Enum("Low Risk", "Moderate Risk", "High Risk", name="pred_risk_enum"), nullable=True
    )
    confidence_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 4), nullable=True)
    contributing_factors: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    explanation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommended_followup_window: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    model_version: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    raw_ai_payload: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    predicted_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    assessment: Mapped["Assessment"] = relationship("Assessment", back_populates="prediction")


class EarlyWarningAlert(Base):
    __tablename__ = "early_warning_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    alert_code: Mapped[str] = mapped_column(String(24), unique=True, nullable=False)
    child_id: Mapped[int] = mapped_column(Integer, ForeignKey("children.id", ondelete="CASCADE"), nullable=False)
    assessment_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("assessments.id", ondelete="SET NULL"), nullable=True)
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
    reviewed_by_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    child: Mapped["Child"] = relationship("Child", back_populates="alerts")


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
    age_group_label: Mapped[str] = mapped_column(String(80), nullable=False, default="All Ages")
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    indian_diet_examples: Mapped[str] = mapped_column(Text, nullable=False)
    clinical_disclaimer: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )


class ChildDietPlan(Base):
    __tablename__ = "child_diet_plans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    child_id: Mapped[int] = mapped_column(Integer, ForeignKey("children.id", ondelete="CASCADE"), nullable=False)
    assessment_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("assessments.id", ondelete="SET NULL"), nullable=True)
    source: Mapped[str] = mapped_column(Enum("ai", "clinician", name="diet_source_enum"), nullable=False, default="clinician")
    protein_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    micronutrient_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    meal_frequency_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    custom_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    child: Mapped["Child"] = relationship("Child", back_populates="diet_plans")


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
    child_id: Mapped[int] = mapped_column(Integer, ForeignKey("children.id", ondelete="CASCADE"), nullable=False)
    assessment_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("assessments.id", ondelete="SET NULL"), nullable=True)
    specialist_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("specialists.id", ondelete="SET NULL"), nullable=True)
    priority: Mapped[str] = mapped_column(
        Enum("Routine", "Priority", "Urgent", name="referral_priority_enum"), nullable=False, default="Routine"
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_timeframe: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(
        Enum("Pending", "Scheduled", "Completed", "Cancelled", name="referral_status_enum"),
        nullable=False,
        default="Pending",
    )
    referred_by_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    child: Mapped["Child"] = relationship("Child", back_populates="referrals")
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
    generated_by_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    filter_risk_status: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    date_from: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    date_to: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    total_children_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_assessments_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    summary_json: Mapped[Optional[Any]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
