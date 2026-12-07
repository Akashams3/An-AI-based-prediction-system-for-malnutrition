from datetime import date
from sqlalchemy import func
from sqlalchemy.orm import Session


def generate_code(db: Session, model_cls, column_name: str, prefix: str, start_num: int = 1001) -> str:
    """
    Generates a readable unique code such as CH-1001, ASM-1001, PAR-1001, ALT-1001.
    """
    col = getattr(model_cls, column_name)
    max_id = db.query(func.max(model_cls.id)).scalar() or 0
    candidate_num = start_num + max_id
    while True:
        candidate = f"{prefix}-{candidate_num}"
        exists = db.query(model_cls).filter(col == candidate).first()
        if not exists:
            return candidate
        candidate_num += 1


def compute_age_months(dob: date | None, explicit_age_months: int | None) -> int | None:
    if explicit_age_months is not None:
        return explicit_age_months
    if dob is None:
        return None
    today = date.today()
    months = (today.year - dob.year) * 12 + (today.month - dob.month)
    if today.day < dob.day:
        months -= 1
    return max(0, months)
