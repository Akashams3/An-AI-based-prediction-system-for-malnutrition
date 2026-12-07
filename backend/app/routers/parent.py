from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.dependencies import require_parent
from app.models import (
    Assessment,
    Child,
    ChildDietPlan,
    NutritionGuideline,
    Specialist,
    SpecialistReferral,
    User,
)
from app.schemas import AssessmentCreateRequest, ChildUpdateRequest
from app.services.ai_service import ai_service
from app.services.code_generator import compute_age_months, generate_code
from app.services.file_storage import delete_uploaded_file, save_child_photo
from app.services.serializers import (
    serialize_assessment,
    serialize_child,
    serialize_diet_plan,
    serialize_guideline,
    serialize_referral,
    serialize_specialist,
)

router = APIRouter(prefix="/api/parent", tags=["Parent Portal"])


def _get_owned_child(db: Session, parent: User, child_code: str) -> Child:
    child = (
        db.query(Child)
        .filter(Child.child_code == child_code, Child.parent_id == parent.id)
        .first()
    )
    if not child:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Child record not found under your parent account.",
        )
    return child


@router.get("/dashboard")
def get_parent_dashboard(
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    children = (
        db.query(Child)
        .filter(Child.parent_id == current_user.id)
        .order_by(Child.created_at.desc())
        .all()
    )
    child_ids = [c.id for c in children]

    assessments = []
    referrals_count = 0
    diet_plans_count = 0
    if child_ids:
        assessments = (
            db.query(Assessment)
            .options(joinedload(Assessment.prediction), joinedload(Assessment.child))
            .filter(Assessment.child_id.in_(child_ids))
            .order_by(Assessment.assessment_date.desc(), Assessment.id.desc())
            .limit(10)
            .all()
        )
        referrals_count = (
            db.query(SpecialistReferral)
            .filter(
                SpecialistReferral.child_id.in_(child_ids),
                SpecialistReferral.status.in_(["Pending", "Scheduled"]),
            )
            .count()
        )
        diet_plans_count = (
            db.query(ChildDietPlan)
            .filter(ChildDietPlan.child_id.in_(child_ids))
            .count()
        )

    return {
        "children": [serialize_child(c) for c in children],
        "assessments": [serialize_assessment(a) for a in assessments],
        "stats": {
            "totalChildren": len(children),
            "totalAssessments": len(assessments),
            "activeReferrals": referrals_count,
            "dietPlansCount": diet_plans_count,
        },
        "aiStatus": ai_service.get_status(db),
    }


@router.get("/children")
def list_parent_children(
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    query = db.query(Child).filter(Child.parent_id == current_user.id)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            (Child.full_name.ilike(like)) | (Child.child_code.ilike(like))
        )
    children = query.order_by(Child.created_at.desc()).all()
    return {"items": [serialize_child(c) for c in children]}


@router.post("/children", status_code=status.HTTP_201_CREATED)
async def register_parent_child(
    name: str = Form(..., min_length=2, max_length=150),
    gender: str = Form(...),
    height_cm: float = Form(...),
    weight_kg: float = Form(...),
    dob: Optional[str] = Form(default=None),
    age_months: Optional[int] = Form(default=None),
    muac_cm: Optional[float] = Form(default=None),
    notes: Optional[str] = Form(default=None),
    photo: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    if gender not in ("Male", "Female", "Other"):
        raise HTTPException(status_code=400, detail="Gender must be Male, Female, or Other.")
    if height_cm < 30 or height_cm > 220:
        raise HTTPException(status_code=400, detail="Height must be between 30 and 220 cm.")
    if weight_kg < 1 or weight_kg > 150:
        raise HTTPException(status_code=400, detail="Weight must be between 1 and 150 kg.")
    if muac_cm is not None and (muac_cm < 5 or muac_cm > 50):
        raise HTTPException(status_code=400, detail="MUAC must be between 5 and 50 cm.")

    parsed_dob = None
    if dob and dob.strip():
        try:
            parsed_dob = date.fromisoformat(dob.strip())
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date of birth format (YYYY-MM-DD).")

    computed_months = compute_age_months(parsed_dob, age_months)
    if computed_months is None:
        raise HTTPException(status_code=400, detail="Either Date of Birth or Age in Months is required.")

    photo_path = await save_child_photo(photo)

    child = Child(
        child_code=generate_code(db, Child, "child_code", "CH"),
        parent_id=current_user.id,
        registered_by_user_id=current_user.id,
        full_name=name.strip(),
        date_of_birth=parsed_dob,
        age_months=computed_months,
        gender=gender,
        guardian_name=current_user.full_name,
        guardian_phone=current_user.phone,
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
def get_parent_child_detail(
    child_code: str,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    child = _get_owned_child(db, current_user, child_code)
    assessments = (
        db.query(Assessment)
        .options(joinedload(Assessment.prediction), joinedload(Assessment.child))
        .filter(Assessment.child_id == child.id)
        .order_by(Assessment.assessment_date.desc(), Assessment.id.desc())
        .all()
    )
    diet_plans = (
        db.query(ChildDietPlan)
        .filter(ChildDietPlan.child_id == child.id)
        .order_by(ChildDietPlan.created_at.desc())
        .all()
    )
    referrals = (
        db.query(SpecialistReferral)
        .options(joinedload(SpecialistReferral.specialist))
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
        "dietPlans": [serialize_diet_plan(p) for p in diet_plans],
        "referrals": [serialize_referral(r) for r in referrals],
        "growthHistory": growth_history,
    }


@router.put("/children/{child_code}")
def update_parent_child(
    child_code: str,
    payload: ChildUpdateRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    child = _get_owned_child(db, current_user, child_code)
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
    if payload.notes is not None:
        child.notes = payload.notes.strip()

    db.commit()
    db.refresh(child)
    return {"child": serialize_child(child)}


@router.delete("/children/{child_code}")
def delete_parent_child(
    child_code: str,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    child = _get_owned_child(db, current_user, child_code)
    photo_path = child.photo_path
    db.delete(child)
    db.commit()
    delete_uploaded_file(photo_path)
    return {"message": "Child record deleted successfully."}


@router.get("/assessments")
def list_parent_assessments(
    child_id: Optional[str] = Query(default=None),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    children = db.query(Child).filter(Child.parent_id == current_user.id).all()
    child_map = {c.child_code: c for c in children}
    if not children:
        return {"items": []}

    query = (
        db.query(Assessment)
        .options(joinedload(Assessment.prediction), joinedload(Assessment.child))
        .filter(Assessment.child_id.in_([c.id for c in children]))
    )
    if child_id:
        target = child_map.get(child_id)
        if not target:
            raise HTTPException(status_code=404, detail="Child not found under your account.")
        query = query.filter(Assessment.child_id == target.id)

    assessments = query.order_by(Assessment.assessment_date.desc(), Assessment.id.desc()).all()
    return {"items": [serialize_assessment(a) for a in assessments]}


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def submit_parent_assessment(
    payload: AssessmentCreateRequest,
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    child = _get_owned_child(db, current_user, payload.child_id)
    assess_date = payload.assessment_date or date.today()
    age_months = compute_age_months(child.date_of_birth, child.age_months)

    assessment = Assessment(
        assessment_code=generate_code(db, Assessment, "assessment_code", "ASM"),
        child_id=child.id,
        submitted_by_user_id=current_user.id,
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


@router.get("/guidance")
def get_parent_guidance(
    child_id: Optional[str] = Query(default=None),
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    children = db.query(Child).filter(Child.parent_id == current_user.id).all()
    selected_child = None
    if child_id:
        selected_child = next((c for c in children if c.child_code == child_id), None)
    elif children:
        selected_child = children[0]

    assessments = []
    diet_plans = []
    if selected_child:
        assessments = (
            db.query(Assessment)
            .options(joinedload(Assessment.prediction), joinedload(Assessment.child))
            .filter(Assessment.child_id == selected_child.id)
            .order_by(Assessment.assessment_date.desc(), Assessment.id.desc())
            .all()
        )
        diet_plans = (
            db.query(ChildDietPlan)
            .filter(ChildDietPlan.child_id == selected_child.id)
            .order_by(ChildDietPlan.created_at.desc())
            .all()
        )

    risk_level = (
        selected_child.latest_risk_status
        if selected_child and selected_child.latest_risk_status in ("Low Risk", "Moderate Risk", "High Risk")
        else None
    )
    guideline_query = db.query(NutritionGuideline).filter(NutritionGuideline.is_active == True)
    if risk_level:
        guideline_query = guideline_query.filter(
            NutritionGuideline.target_risk_level.in_(["All", risk_level])
        )
    guidelines = guideline_query.order_by(NutritionGuideline.id.asc()).all()

    return {
        "children": [serialize_child(c) for c in children],
        "selectedChild": serialize_child(selected_child) if selected_child else None,
        "assessments": [serialize_assessment(a) for a in assessments],
        "dietPlans": [serialize_diet_plan(p) for p in diet_plans],
        "guidelines": [serialize_guideline(g) for g in guidelines],
        "aiStatus": ai_service.get_status(db),
    }


@router.get("/referrals")
def get_parent_referrals(
    current_user: User = Depends(require_parent),
    db: Session = Depends(get_db),
):
    children = db.query(Child).filter(Child.parent_id == current_user.id).all()
    child_ids = [c.id for c in children]
    referrals = []
    if child_ids:
        referrals = (
            db.query(SpecialistReferral)
            .options(joinedload(SpecialistReferral.specialist), joinedload(SpecialistReferral.child))
            .filter(SpecialistReferral.child_id.in_(child_ids))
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
        "aiStatus": ai_service.get_status(db),
    }
