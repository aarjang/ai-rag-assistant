import os
from typing import List, Generator
from fastapi import UploadFile
from sqlmodel import Session
from app.models.document import Document, DocumentChunk
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader, Docx2txtLoader, TextLoader
import tempfile
import shutil

# Mock Embedding function for now, or use Gemini if key available
# We will use random embeddings if no key to allow app to start
import random

def get_embedding(text: str) -> List[float]:
    # TODO: Integrate with real provider (Gemini/OpenAI)
    # Using random 768 float vector for structure test
    return [random.random() for _ in range(768)]

class RAGService:
    def __init__(self):
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200
        )

    def process_file(self, file: UploadFile, session: Session) -> Document:
        # Save temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{file.filename}") as tmp:
            shutil.copyfileobj(file.file, tmp)
            tmp_path = tmp.name

        try:
            # Load Content
            text = ""
            if file.filename.endswith(".pdf"):
                loader = PyPDFLoader(tmp_path)
                pages = loader.load()
                text = "\n".join([p.page_content for p in pages])
            elif file.filename.endswith(".docx"):
                loader = Docx2txtLoader(tmp_path) 
                docs = loader.load()
                text = "\n".join([d.page_content for d in docs])
            else: # txt
                loader = TextLoader(tmp_path)
                docs = loader.load()
                text = "\n".join([d.page_content for d in docs])

            # Create Document Record
            db_doc = Document(filename=file.filename, content=text[:5000]) # Limit stored raw content or save to object storage
            session.add(db_doc)
            session.commit()
            session.refresh(db_doc)

            # Chunk & Embed
            chunks = self.text_splitter.split_text(text)
            for i, chunk_text in enumerate(chunks):
                embedding = get_embedding(chunk_text)
                db_chunk = DocumentChunk(
                    document_id=db_doc.id,
                    content=chunk_text,
                    chunk_index=i,
                    embedding=embedding
                )
                session.add(db_chunk)
            session.commit()
            
            return db_doc
        finally:
            os.remove(tmp_path)

    def search(self, session: Session, query: str, k: int = 5) -> List[DocumentChunk]:
        query_embedding = get_embedding(query)
        # Proper PGVector search
        # Using l2_distance
        from sqlalchemy import text
        
        # SQLModel doesn't support vector ops natively gracefully yet in pure python queries often
        # using raw sql or finding workaround. 
        # But pgvector-python + sqlmodel usually works like:
        # results = session.exec(select(DocumentChunk).order_by(DocumentChunk.embedding.l2_distance(query_embedding)).limit(k)).all()
        
        # note: l2_distance might be <-> operator
        
        results = session.exec(
            DocumentChunk.metadata.tables["documentchunk"].select()
            .order_by(DocumentChunk.embedding.cosine_distance(query_embedding))
            .limit(k)
        ).all()
        
        # Convert back to list of model objects if needed, or just return rows
        # The above raw select returns rows. Let's try the ORM way if possible
        
        from pgvector.sqlalchemy import Vector
        
        stmt = select(DocumentChunk).order_by(DocumentChunk.embedding.cosine_distance(query_embedding)).limit(k)
        results = session.exec(stmt).all()
        
        return results

rag_service = RAGService()
