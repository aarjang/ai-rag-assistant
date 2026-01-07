from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from app.api.deps import SessionDep
from app.core import security
from app.models.user import User, UserCreate, UserRead, UserRole
from sqlmodel import select

router = APIRouter()

@router.post("/login/access-token")
def login_access_token(
    session: SessionDep, form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    """
    OAuth2 compatible token login, get an access token for future requests
    """
    user = session.exec(select(User).where(User.email == form_data.username)).first()
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    
    # NOTE: We allow unapproved users to login to see a "Waiting for approval" screen,
    # but actual protected endpoints will check 'get_current_approved_user'
    
    return {
        "access_token": security.create_access_token(user.id),
        "token_type": "bearer",
        "user_role": user.role,
        "is_approved": user.is_approved
    }

@router.post("/register", response_model=UserRead)
def register_user(
    *,
    session: SessionDep,
    user_in: UserCreate,
) -> Any:
    """
    Create new user without the need to be logged in
    """
    user = session.exec(select(User).where(User.email == user_in.email)).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system",
        )
    
    # First user is admin automatically? Or just manual seed?
    # For safety, let's make everyone CLIENT by default.
    # Admin can promote people.
    
    user_create = User.from_orm(user_in)
    user_create.hashed_password = security.get_password_hash(user_in.password)
    user_create.role = UserRole.CLIENT 
    user_create.is_approved = False # Default to False
    
    # Check if DB is empty, maybe make first user admin?
    # Simple check:
    all_users = session.exec(select(User)).all()
    if not all_users:
        user_create.role = UserRole.ADMIN
        user_create.is_approved = True

    db_user = User.model_validate(user_create)
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user
