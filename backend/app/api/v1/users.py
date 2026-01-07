from typing import Any, List
from fastapi import APIRouter, HTTPException
from sqlmodel import select
from app.api.deps import SessionDep, CurrentUser, CurrentAdmin
from app.models.user import User, UserRead, UserUpdate

router = APIRouter()

@router.get("/", response_model=List[UserRead])
def read_users(
    session: SessionDep,
    current_user: CurrentAdmin,
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve users. Only for Admin.
    """
    users = session.exec(select(User).offset(skip).limit(limit)).all()
    return users

@router.patch("/{user_id}", response_model=UserRead)
def update_user(
    *,
    session: SessionDep,
    current_user: CurrentAdmin, # Only admin can modify others
    user_id: int,
    user_in: UserUpdate,
) -> Any:
    """
    Update a user. Admin Only.
    """
    db_user = session.get(User, user_id)
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_data = user_in.model_dump(exclude_unset=True)
    for key, value in user_data.items():
        setattr(db_user, key, value)
    
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user

@router.get("/me", response_model=UserRead)
def read_user_me(current_user: CurrentUser) -> Any:
    """
    Get current user.
    """
    return current_user
