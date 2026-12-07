"""
Idempotent database bootstrap script for NutriGuard AI.
Creates:
  1. Initial Admin account from backend/.env (since public admin signup is disabled)
  2. Portal configuration rows in `portal_config`
  3. Initial clinical nutrition guidelines in `nutrition_guidelines`
  4. Initial specialist clinic directory rows in `specialists`

Does NOT seed fake children, fake assessments, or fake alerts.
"""

from app.config import settings
from app.database import Base, SessionLocal, engine, ensure_database_exists
from app.models import NutritionGuideline, PortalConfig, Specialist, User, UserPreference
from app.security import hash_password
from app.services.code_generator import generate_code

DEFAULT_PORTAL_CONFIG = {
    "program_name": "Community Pediatric Nutrition Program",
    "support_email": "support@nutriguard-portal.org",
    "helpline_phone": "+91 1800-000-2410",
    "support_hours": "Mon-Sat • 9:00 AM - 6:00 PM",
    "portal_tagline": "Pediatric Nutrition Screening & Early Warning Portal • Role-Protected Family & Clinical Access",
    "medical_disclaimer": (
        "NutriGuard AI is an early-warning screening and nutritional support tool. "
        "It does not provide a medical diagnosis and does not replace evaluation by "
        "a qualified pediatrician or healthcare professional. Optional child photographs "
        "are reference inputs only and photo-only analysis cannot medically diagnose malnutrition."
    ),
}

DEFAULT_NUTRITION_GUIDELINES = [
    {
        "title": "Protein & Growth Support",
        "category": "Protein & Growth",
        "target_risk_level": "All",
        "age_group_label": "6-60 months",
        "summary": "Include easily digestible plant and dairy/animal protein in daily meals to support lean tissue growth and recovery.",
        "indian_diet_examples": "Moong dal khichdi with ghee, mashed paneer, boiled egg, curd, sprouted moong chilla, soy chunks curry.",
        "clinical_disclaimer": "Supportive nutrition guidance only; adjust portions based on child age and pediatrician advice.",
    },
    {
        "title": "Iron & Micronutrient Enrichment",
        "category": "Iron & Micronutrients",
        "target_risk_level": "Moderate Risk",
        "age_group_label": "6-60 months",
        "summary": "Pair iron-rich foods with vitamin C sources to boost absorption and prevent micronutrient deficiency.",
        "indian_diet_examples": "Ragi porridge (nachni), palak dal, drumstick leaves soup, roasted chana powder, amla or lemon juice drops, dates mash.",
        "clinical_disclaimer": "Children with suspected anemia or moderate malnutrition should receive clinical micronutrient evaluation.",
    },
    {
        "title": "High-Energy Nutrient-Dense Catch-Up Meals",
        "category": "Energy-Dense Meals",
        "target_risk_level": "High Risk",
        "age_group_label": "12-60 months",
        "summary": "Provide small, frequent calorie- and nutrient-dense meals every 2-3 hours when catch-up weight gain is needed.",
        "indian_diet_examples": "Peanut-jaggery chikki mash, banana-milk-nut powder smoothie, suji halwa with milk and ghee, sattu porridge.",
        "clinical_disclaimer": "High-risk children require immediate pediatrician evaluation before intensive therapeutic feeding.",
    },
    {
        "title": "Infant Complementary Feeding (6-24 Months)",
        "category": "Age-Specific Feeding",
        "target_risk_level": "Low Risk",
        "age_group_label": "6-24 months",
        "summary": "Continue breastfeeding alongside thick, diverse mashed family foods 3-4 times daily plus healthy snacks.",
        "indian_diet_examples": "Mashed dal-rice with ghee, mashed boiled potato and carrot, suji kheer, soft idli soaked in sambar.",
        "clinical_disclaimer": "Consult a pediatric nurse or doctor if the infant refuses feeds or shows signs of illness.",
    },
]

DEFAULT_SPECIALISTS = [
    {
        "name": "Pediatric Nutrition Clinic",
        "specialty": "Pediatric Nutrition & Growth Rehabilitation",
        "facility_name": "Community Child Nutrition Center",
        "phone": "+91 1800-000-2410",
        "email": "nutrition-clinic@healthcenter.org",
        "address": "District Primary Health Campus, Block A",
        "availability": "Mon-Sat, 9:00 AM - 4:00 PM",
    },
    {
        "name": "Department of Pediatrics & Child Development",
        "specialty": "General Pediatrics & Malnutrition Management",
        "facility_name": "District General Hospital",
        "phone": "+91 1800-000-2411",
        "email": "pediatrics@healthcenter.org",
        "address": "OPD Wing 2, District Hospital Road",
        "availability": "Mon-Fri, 8:30 AM - 3:00 PM",
    },
]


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
            else:
                print(f"[seed] Admin user already exists: {email}")
        else:
            print("[seed] Skipping admin seed (SEED_ADMIN_EMAIL/PASSWORD not set in .env).")

        # 2. Portal config
        for key, value in DEFAULT_PORTAL_CONFIG.items():
            existing_cfg = db.query(PortalConfig).filter(PortalConfig.config_key == key).first()
            if not existing_cfg:
                db.add(PortalConfig(config_key=key, config_value=value))
        print("[seed] Verified portal_config table entries.")

        # 3. Nutrition guidelines
        if db.query(NutritionGuideline).count() == 0:
            for item in DEFAULT_NUTRITION_GUIDELINES:
                db.add(NutritionGuideline(**item))
            print(f"[seed] Seeded {len(DEFAULT_NUTRITION_GUIDELINES)} nutrition guidelines.")
        else:
            print("[seed] Nutrition guidelines already present.")

        # 4. Specialist clinics
        if db.query(Specialist).count() == 0:
            for item in DEFAULT_SPECIALISTS:
                db.add(Specialist(**item))
            print(f"[seed] Seeded {len(DEFAULT_SPECIALISTS)} specialist clinics.")
        else:
            print("[seed] Specialist directory already present.")

        db.commit()
        print("[seed] Done.")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
