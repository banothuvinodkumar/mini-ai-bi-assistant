import json
import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import AsyncGenerator, List

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.chat import ChatMessageModel
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse
from app.services.assistant_service import generate_assistant_response, stream_assistant_events

router = APIRouter()

@router.get("/history", response_model=List[dict])
def get_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Fetch stored permanent chat history for current user.
    """
    msgs = db.query(ChatMessageModel).filter(
        ChatMessageModel.user_id == current_user.id
    ).order_by(ChatMessageModel.created_at.asc()).all()

    return [
        {
            "id": str(m.id),
            "role": m.role,
            "content": m.content,
            "citations": m.citations or [],
            "suggestedFollowups": m.suggested_followups or [],
            "timestamp": m.created_at.strftime("%I:%M %p") if m.created_at else ""
        }
        for m in msgs
    ]

@router.delete("/history")
def clear_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete permanent stored chat history for current user.
    """
    db.query(ChatMessageModel).filter(ChatMessageModel.user_id == current_user.id).delete()
    db.commit()
    return {"status": "cleared"}

@router.post("/chat", response_model=AssistantChatResponse)
def chat_assistant(
    request: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Standard synchronous JSON response endpoint for CareerMatch AI Assistant.
    Saves user prompt and AI response permanently in database.
    """
    if not request.query or not request.query.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query prompt cannot be empty."
        )

    # 1. Save User Query to DB
    user_msg = ChatMessageModel(
        user_id=current_user.id,
        role="user",
        content=request.query.strip()
    )
    db.add(user_msg)
    db.commit()

    # 2. Generate Assistant Response
    full_response = generate_assistant_response(db, current_user.id, request)

    # 3. Save Assistant Response to DB
    assistant_msg = ChatMessageModel(
        user_id=current_user.id,
        role="assistant",
        content=full_response.answer,
        citations=[c.model_dump() for c in full_response.citations],
        suggested_followups=full_response.suggested_followups
    )
    db.add(assistant_msg)
    db.commit()

    return full_response

@router.post("/chat/stream")
async def chat_assistant_stream(
    request: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Streaming SSE / Chunked text endpoint for real-time AI response rendering.
    Saves user prompt and assistant response permanently in database.
    """
    if not request.query or not request.query.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query prompt cannot be empty."
        )

    # Save User Query to DB
    user_msg = ChatMessageModel(
        user_id=current_user.id,
        role="user",
        content=request.query.strip()
    )
    db.add(user_msg)
    db.commit()

    def save_assistant_message(full_answer: str, citations: list, followups: list) -> None:
        assistant_msg = ChatMessageModel(
            user_id=current_user.id,
            role="assistant",
            content=full_answer,
            citations=[c.model_dump() for c in citations],
            suggested_followups=followups,
        )
        db.add(assistant_msg)
        db.commit()

    return StreamingResponse(
        stream_assistant_events(db, current_user.id, request, on_complete=save_assistant_message),
        media_type="text/event-stream",
    )
