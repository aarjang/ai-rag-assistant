from sqlmodel import Session, select
from app.models.user import User, UserRole
from app.core.security import get_password_hash
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_initial_data(session: Session) -> None:
    try:
        admin_email = "admin"  # Using "admin" as requested; schema allows str
        
        user = session.exec(select(User).where(User.email == admin_email)).first()
        if not user:
            user = User(
                email=admin_email,
                hashed_password=get_password_hash("12345678aA!"),
                role=UserRole.ADMIN,
                is_active=True,
                is_approved=True,
                full_name="Default Admin"
            )
            session.add(user)
            session.commit()
            session.refresh(user)
            logger.info(f"Created default admin user: {admin_email}")
        else:
            logger.info(f"Admin user {admin_email} already exists")
    except Exception as e:
        logger.error(f"Error creating initial data: {e}")
