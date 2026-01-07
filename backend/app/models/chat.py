from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from datetime import datetime

class Chat(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    title: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    messages: List["Message"] = Relationship(back_populates="chat")

class Message(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    chat_id: int = Field(foreign_key="chat.id")
    role: str # "user" or "ai"
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    chat: Optional[Chat] = Relationship(back_populates="messages")
