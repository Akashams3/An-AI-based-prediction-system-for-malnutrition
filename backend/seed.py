"""
Idempotent database bootstrap script for NutriGuard AI (Group / District-Level).
Creates:
  1. Initial Admin account from backend/.env
  2. Portal configuration rows in `portal_config`
  3. Initial community nutrition guidelines in `nutrition_guidelines`
  4. Initial specialist clinic directory rows in `specialists`
  5. Baseline Indian districts from Prediction_AI/dataset/datafile.csv into `districts`
"""

import pandas as pd
from app.config import settings
from app.database import Base, SessionLocal, engine, ensure_database_exists
from app.models import (
    District,
    NutritionGuideline,
    PortalConfig,
    Specialist,
    User,
    UserPreference,
)
from app.security import hash_password
from app.services.ai_service import (
    DATASET_CSV_PATH,
    ai_service,
    classify_group_risk,
)
from app.services.code_generator import generate_code

DEFAULT_PORTAL_CONFIG = {
    "program_name": "Community Pediatric Nutrition Program",
    "support_email": "support@nutriguard-portal.org",
    "helpline_phone": "+91 1800-000-2410",
    "support_hours": "Mon-Sat • 9:00 AM - 6:00 PM",
    "portal_tagline": "AI-Based Group & District Malnutrition Risk Prediction • Early Warning System",
    "medical_disclaimer": (
        "NutriGuard AI is a population and community-level nutritional screening "
        "and early-warning decision support system powered by district survey indicators. "
        "Predicted stunting, wasting, and underweight rates support public-health planning "
        "and do not replace clinical diagnosis by qualified pediatricians."
    ),
}

DEFAULT_NUTRITION_GUIDELINES = [
    {
        "title": "Community Protein & Growth Support",
        "category": "Protein & Growth",
        "target_risk_level": "All",
        "age_group_label": "6-60 months",
        "summary": "Promote locally available plant and dairy proteins across Anganwadi and community feeding programs to reduce stunting and underweight prevalence.",
        "indian_diet_examples": "Moong dal khichdi with ghee, roasted chana, boiled egg, paneer/curd, sprouted moong chilla, soy-enriched supplementary mixes.",
        "clinical_disclaimer": "Community nutrition guidance only; coordinate severely wasted children with district pediatric centers.",
    },
    {
        "title": "Iron & Micronutrient Fortification Drive",
        "category": "Iron & Micronutrients",
        "target_risk_level": "Moderate Risk",
        "age_group_label": "6-59 months",
        "summary": "Address childhood and maternal anaemia by pairing iron-rich staples with vitamin C sources in group meal programs.",
        "indian_diet_examples": "Ragi (nachni) porridge, palak dal, drumstick leaves soup, jaggery-peanut chikki, amla or lemon juice drops.",
        "clinical_disclaimer": "Districts with elevated anaemia prevalence should pair dietary enrichment with IFA supplementation.",
    },
    {
        "title": "High-Risk Wasting & Catch-Up Feeding Protocol",
        "category": "Energy-Dense Meals",
        "target_risk_level": "High Risk",
        "age_group_label": "6-60 months",
        "summary": "Prioritize energy-dense, frequent community supplementary feeds and WASH sanitation improvements in high-risk districts.",
        "indian_diet_examples": "Peanut-jaggery energy mixes, sattu porridge with milk/ghee, suji halwa, banana-milk-nut mash.",
        "clinical_disclaimer": "High-risk regions require immediate NRC (Nutrition Rehabilitation Center) referral pathways.",
    },
    {
        "title": "Complementary Feeding & Maternal Care (6-24m)",
        "category": "Age-Specific Feeding",
        "target_risk_level": "Low Risk",
        "age_group_label": "6-24 months",
        "summary": "Sustain exclusive breastfeeding for 6 months followed by diverse, thick complementary foods alongside antenatal nutrition.",
        "indian_diet_examples": "Mashed dal-rice with ghee, mashed boiled potato/carrot, suji kheer, soft idli soaked in sambar.",
        "clinical_disclaimer": "Supportive public health guidance for routine community growth monitoring.",
    },
]

DEFAULT_SPECIALISTS = [
    {
        "name": "District Nutrition Rehabilitation Center (NRC)",
        "specialty": "Severe Acute Malnutrition & Community Rehabilitation",
        "facility_name": "Community Child Nutrition Center",
        "phone": "+91 1800-000-2410",
        "email": "nrc-support@healthcenter.org",
        "address": "District Primary Health Campus, Block A",
        "availability": "Mon-Sat, 9:00 AM - 4:00 PM",
    },
    {
        "name": "Department of Community Pediatrics",
        "specialty": "Regional Child Health & Immunization",
        "facility_name": "District General Hospital",
        "phone": "+91 1800-000-2411",
        "email": "pediatrics@healthcenter.org",
        "address": "OPD Wing 2, District Hospital Road",
        "availability": "Mon-Fri, 8:30 AM - 3:00 PM",
    },
]


def _to_float_or_none(val):
    try:
        v = pd.to_numeric(val, errors="coerce")
        return round(float(v), 2) if pd.notna(v) else None
    except Exception:
        return None


def seed_districts_from_csv(db) -> None:
    if db.query(District).count() > 0:
        return
    if not DATASET_CSV_PATH.exists():
        print(f"[seed] Dataset CSV not found at {DATASET_CSV_PATH}; skipping districts seed.")
        return

    df = pd.read_csv(DATASET_CSV_PATH)
    feature_names = ai_service.get_feature_names()
    medians = ai_service.get_medians()

    stunting_col = "Children under 5 years who are stunted (height-for-age)18 (%)"
    wasting_col = "Children under 5 years who are wasted (weight-for-height)18 (%)"
    underweight_col = "Children under 5 years who are underweight (weight-for-age)18 (%)"

    batch = []
    for idx, row in df.iterrows():
        district_name = str(row.get("District Names", f"District {idx + 1}")).strip()
        state_name = str(row.get("State/UT", "Unknown")).strip()
        st = _to_float_or_none(row.get(stunting_col))
        wa = _to_float_or_none(row.get(wasting_col))
        uw = _to_float_or_none(row.get(underweight_col))

        risk = classify_group_risk(st or 0.0, wa or 0.0, uw or 0.0)

        indicators = {}
        for col in feature_names:
            num = _to_float_or_none(row.get(col))
            indicators[col] = num if num is not None else round(float(medians.get(col, 0.0)), 2)

        batch.append(
            District(
                district_code=f"DST-{1001 + idx}",
                district_name=district_name,
                state_name=state_name,
                baseline_stunting_pct=st,
                baseline_wasting_pct=wa,
                baseline_underweight_pct=uw,
                latest_risk_status=risk,
                indicators_json=indicators,
            )
        )

    db.bulk_save_objects(batch)
    print(f"[seed] Seeded {len(batch)} districts from datafile.csv.")


def run_seed():
    ensure_database_exists()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Admin account from .env
        if settings.SEED_ADMIN_EMAIL and settings.SEED_ADMIN_PASSWORD:
            email = settings.SEED_ADMIN_EMAIL.strip().lower()
            existing_admin = db.query(User).filter(User.email == email).first()
            if not existing_admin:
                admin_user = User(
                    user_code=generate_code(db, User, "user_code", "ADM", start_num=1),
                    full_name=settings.SEED_ADMIN_NAME,
                    email=email,
                    phone="",
                    password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
                    role="admin",
                    title=settings.SEED_ADMIN_TITLE,
                    facility=settings.SEED_ADMIN_FACILITY,
                )
                db.add(admin_user)
                db.flush()
                db.add(UserPreference(user_id=admin_user.id))
                print(f"[seed] Created initial admin user: {email}")

        # 2. Portal config
        for key, value in DEFAULT_PORTAL_CONFIG.items():
            existing_cfg = db.query(PortalConfig).filter(PortalConfig.config_key == key).first()
            if not existing_cfg:
                db.add(PortalConfig(config_key=key, config_value=value))

        # 3. Nutrition guidelines
        if db.query(NutritionGuideline).count() == 0:
            for item in DEFAULT_NUTRITION_GUIDELINES:
                db.add(NutritionGuideline(**item))

        # 4. Specialist clinics
        if db.query(Specialist).count() == 0:
            for item in DEFAULT_SPECIALISTS:
                db.add(Specialist(**item))

        # 5. Districts from Prediction_AI/dataset/datafile.csv
        seed_districts_from_csv(db)

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
