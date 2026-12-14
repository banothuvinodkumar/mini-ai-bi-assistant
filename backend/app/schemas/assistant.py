from pydantic import BaseModel
from typing import List, Optional, Literal

class ChatMessage(BaseModel):
    role: str
    content: str

class AssistantChatRequest(BaseModel):
    query: str
    resume_id: Optional[int] = None
    job_id: Optional[int] = None
    messages: List[ChatMessage] = []
    mode: Literal["auto", "career", "general"] = "auto"

class AssistantCitation(BaseModel):
    id: str
    content: str
    score: float
    citation: str

class AssistantChatResponse(BaseModel):
    answer: str
    citations: List[AssistantCitation] = []
    suggested_followups: List[str] = []
