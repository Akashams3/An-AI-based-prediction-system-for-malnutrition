from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_token_payload, get_current_user
from app.models import RevokedToken, User, UserPreference
from app.schemas import (
    AuthResponse,
    LoginRequest,
    ParentRegisterRequest,
    UserProfileUpdateRequest,
)
from app.security import create_access_token, hash_password, verify_password
from app.services.code_generator import generate_code
from app.services.serializers import serialize_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/parent/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_parent(payload: ParentRegisterRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        user_code=generate_code(db, User, "user_code", "PAR"),
        full_name=payload.full_name.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        role="parent",
        assigned_state=payload.state_name.strip(),
        assigned_district=payload.district_name.strip(),
    )
    db.add(user)
    db.flush()

    prefs = UserPreference(user_id=user.id)
    db.add(prefs)
    db.commit()
    db.refresh(user)

    token, _, _ = create_access_token(user.id, user.role, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.post("/parent/login", response_model=AuthResponse)
def login_parent(payload: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email, User.is_active == True).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if user.role != "parent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator accounts must sign in through the separate Admin Portal.",
        )

    token, _, _ = create_access_token(user.id, user.role, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.post("/admin/login", response_model=AuthResponse)
def login_admin(payload: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email, User.is_active == True).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator credentials.",
        )

    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Administrator privileges required.",
        )

    token, _, _ = create_access_token(user.id, user.role, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.post("/logout")
def logout(
    payload: dict = Depends(get_current_token_payload),
    db: Session = Depends(get_db),
):
    jti = payload.get("jti")
    exp_ts = payload.get("exp")
    if jti:
        existing = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
        if not existing:
            exp_dt = datetime.utcfromtimestamp(exp_ts) if exp_ts else datetime.utcnow()
            db.add(RevokedToken(jti=jti, expires_at=exp_dt))
            db.commit()
    return {"message": "Signed out successfully."}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"user": serialize_user(current_user)}


@router.patch("/me")
def update_me(
    payload: UserProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.fullName is not None:
        current_user.full_name = payload.fullName.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip()

    if current_user.role == "admin":
        if payload.title is not None:
            current_user.title = payload.title.strip()
        if payload.facility is not None:
            current_user.facility = payload.facility.strip()
        if payload.email is not None:
            new_email = payload.email.strip().lower()
            if new_email != current_user.email:
                conflict = db.query(User).filter(User.email == new_email).first()
                if conflict:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="Email address is already in use.",
                    )
                current_user.email = new_email

    db.commit()
    db.refresh(current_user)
    return {"user": serialize_user(current_user)}
