from typing import Any, List
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from sqlmodel import select
from app.api.deps import SessionDep, CurrentUser
from app.models.chat import Chat, Message
from app.services.chat_service import chat_service
from pydantic import BaseModel

router = APIRouter()

class ChatCreate(BaseModel):
    title: str

class ChatMessageCreate(BaseModel):
    content: str
    chat_id: int

@router.post("/", response_model=Chat)
def create_chat(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    chat_in: ChatCreate,
) -> Any:
    """
    Create a new chat session.
    """
    return chat_service.create_chat(current_user.id, chat_in.title, session)

@router.get("/", response_model=List[Chat])
def list_chats(
    session: SessionDep,
    current_user: CurrentUser,
) -> Any:
    """
    List all chats for the current user.
    """
    return chat_service.get_user_chats(current_user.id, session)

@router.get("/{chat_id}/history", response_model=List[Message])
def get_chat_history(
    chat_id: int,
    session: SessionDep,
    current_user: CurrentUser,
) -> Any:
    """
    Get full history of a chat.
    """
    return chat_service.get_chat_history(chat_id, current_user.id, session)

@router.post("/send")
def send_message(
    *,
    session: SessionDep,
    current_user: CurrentUser, # Must be approved
    message_in: ChatMessageCreate,
) -> Any:
    """
    Send a message to a chat and get a streaming response.
    """
    return StreamingResponse(
        chat_service.send_message(current_user.id, message_in.chat_id, message_in.content, session),
        media_type="text/plain"
    )
