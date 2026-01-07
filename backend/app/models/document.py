from typing import Optional, List
from sqlmodel import Field, SQLModel
from datetime import datetime
from pgvector.sqlalchemy import Vector
from sqlalchemy import Column

class Document(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    filename: str
    content: str # Raw content, or maybe summary
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # We might store chunks in a separate table for better RAG
    # checking DocumentChunk model below

class DocumentChunk(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: int = Field(foreign_key="document.id")
    content: str
    chunk_index: int
    embedding: List[float] = Field(sa_column=Column(Vector(768))) # Assumption: 768 dim for Gemini/HuggingFace embeddings

