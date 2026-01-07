from typing import Any, List
from fastapi import APIRouter, UploadFile, File, HTTPException
from sqlmodel import select
from app.api.deps import SessionDep, CurrentAdmin
from app.models.document import Document
from app.services.rag_service import rag_service

router = APIRouter()

@router.post("/upload", response_model=Document)
def upload_document(
    session: SessionDep,
    current_user: CurrentAdmin,
    file: UploadFile = File(...),
) -> Any:
    """
    Upload a document (PDF, DOCX, TXT) to the knowledge base.
    Admin only.
    """
    allowed_types = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"]
    if file.content_type not in allowed_types and not file.filename.endswith((".pdf", ".docx", ".txt")):
         raise HTTPException(400, "Invalid file type")
         
    return rag_service.process_file(file, session)

@router.get("/", response_model=List[Document])
def list_documents(
    session: SessionDep,
    current_user: CurrentAdmin,
) -> Any:
    """
    List all documents in the knowledge base.
    """
    return session.exec(select(Document).order_by(Document.created_at.desc())).all()
