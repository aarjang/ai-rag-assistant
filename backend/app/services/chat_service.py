from typing import List, Generator
from sqlmodel import Session, select
from app.models.chat import Chat, Message
from app.models.user import User
from app.services.rag_service import rag_service
from app.core.config import settings
import random
import time

class ChatService:
    def create_chat(self, user_id: int, title: str, session: Session) -> Chat:
        chat = Chat(user_id=user_id, title=title)
        session.add(chat)
        session.commit()
        session.refresh(chat)
        return chat

    def get_user_chats(self, user_id: int, session: Session) -> List[Chat]:
        return session.exec(select(Chat).where(Chat.user_id == user_id).order_by(Chat.created_at.desc())).all()

    def get_chat_history(self, chat_id: int, user_id: int, session: Session) -> List[Message]:
        # Verify ownership
        chat = session.get(Chat, chat_id)
        if not chat or chat.user_id != user_id:
            return []
        return session.exec(select(Message).where(Message.chat_id == chat_id).order_by(Message.created_at)).all()

    def send_message(self, user_id: int, chat_id: int, content: str, session: Session) -> Generator[str, None, None]:
        # 1. Save User Message
        chat = session.get(Chat, chat_id)
        if not chat or chat.user_id != user_id:
            yield "Error: Chat not found"
            return

        user_msg = Message(chat_id=chat_id, role="user", content=content)
        session.add(user_msg)
        session.commit()

        # 2. RAG Retrieval
        # We need to find relevant docs
        relevant_chunks = rag_service.search(session, content)
        context = "\n\n".join([c.content for c in relevant_chunks])

        # 3. Construct Prompt
        system_prompt = f"""You are a helpful AI assistant for an organization. 
        Answer the user's question based ONLY on the following context. 
        If the answer is not in the context, say "I don't have information about that in my knowledge base."
        
        Context:
        {context}
        """
        
        # 4. Call LLM (Mock for now, or real if configured)
        # Streaming response simulation
        response_text = ""
        
        if settings.AI_PROVIDER == "mock":
            full_response = f"Based on the documents check, here is what I found:\n\n(Simulated Answer based on context length {len(context)})\n\n"
            if not context:
                full_response = "I don't have information about that in my knowledge base."
            else:
                 full_response += f"Found {len(relevant_chunks)} relevant sections. One mentions: {relevant_chunks[0].content[:100]}..."

            for word in full_response.split():
                yield word + " "
                time.sleep(0.05)
                response_text += word + " "
        else:
            # TODO: Integrate Real Gemini/OpenAI here
            # For now, fallback to mock if key missing
            yield "AI Provider integration pending. Using Mock.\n"
            response_text = "AI Provider integration pending."

        # 5. Save AI Response
        ai_msg = Message(chat_id=chat_id, role="ai", content=response_text)
        session.add(ai_msg)
        session.commit()

chat_service = ChatService()
