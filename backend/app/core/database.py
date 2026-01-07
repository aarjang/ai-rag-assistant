from sqlmodel import SQLModel, create_engine, Session
from app.core.config import settings

# pgvector support is automatic with recent sqlmodel/sqlalchemy versions if pgvector is installed
# But we might need to ensure the extension is created. 
# For now, we rely on the pgvector docker image which usually comes with it.

engine = create_engine(settings.DATABASE_URL)

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
