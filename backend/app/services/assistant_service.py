import asyncio
import json
import re
from datetime import datetime
from typing import List, Dict, Any, Optional, AsyncGenerator, Tuple
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.resume import Resume
from app.models.job import Job
from app.rag.rag_service import retrieve_relevant_chunks
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse, AssistantCitation
from app.services.web_search_service import fetch_live_web_context

_CAREER_KEYWORDS = (
    "resume", "cv", "job", "role", "position", "skill", "skills", "score",
    "match", "ats", "cover letter", "interview", "project", "projects",
    "experience", "education", "bullet", "bullets", "pitch", "elevator",
    "salary", "career", "company", "hiring", "recruiter", "application",
    "portfolio", "linkedin", "qualification", "missing", "improve", "gap",
)

_GREETING_PATTERN = re.compile(
    r"^\s*(hi|hello|hey|yo|hiya|good\s+(morning|afternoon|evening)|howdy|sup|what'?s\s+up|how\s+are\s+you|who\s+are\s+you|what\s+can\s+you\s+do|thanks|thank\s+you|thx|bye|goodbye|ok|okay|cool|nice)\b[!.? ]*$",
    re.IGNORECASE,
)


def _resolve_effective_mode(query: str, requested_mode: str) -> str:
    """Determines whether to run in 'career' (RAG-grounded) or 'general' chatbot mode."""
    if requested_mode in ("career", "general"):
        return requested_mode

    q = query.strip()
    if _GREETING_PATTERN.match(q):
        return "general"

    q_lower = q.lower()
    if any(re.search(r"\b" + re.escape(kw) + r"\b", q_lower) for kw in _CAREER_KEYWORDS):
        return "career"

    return "general"


def _get_clean_gemini_key() -> str:
    raw = (settings.GEMINI_API_KEY or "").strip().strip('"').strip("'")
    if raw.startswith("GEMINI_API_KEY="):
        raw = raw.split("=", 1)[1].strip().strip('"').strip("'")
    return raw


def _has_valid_gemini_key() -> bool:
    key = _get_clean_gemini_key()
    return bool(key and len(key) > 10 and not key.startswith("your_"))


def _build_context(
    db: Session,
    user_id: int,
    request: AssistantChatRequest,
    effective_mode: str = "career",
) -> Tuple[List[AssistantCitation], str, str, str]:
    """Fetches resume RAG chunks, job context, and optional live web context."""
    citations: List[AssistantCitation] = []
    resume_context_str = ""
    job_context_str = ""

    web_context_str, web_citations = fetch_live_web_context(request.query)
    if web_citations:
        citations.extend(web_citations)

    if effective_mode == "general":
        return citations, "", "", web_context_str

    if request.resume_id:
        resume = db.query(Resume).filter(Resume.id == request.resume_id, Resume.user_id == user_id).first()
        if resume:
            profile = resume.parsed_profile or {}
            resume_context_str = f"Candidate Name: {profile.get('name', 'Candidate')}\n"
            resume_context_str += f"Summary: {profile.get('summary', '')}\n"
            resume_context_str += f"Skills: {', '.join(profile.get('skills', []))}\n"

            rag_results = retrieve_relevant_chunks(
                user_id=user_id,
                resume_id=request.resume_id,
                query=request.query,
                top_k=4,
            )
            for item in rag_results:
                citations.append(AssistantCitation(
                    id=item.get("id", ""),
                    content=item.get("content", ""),
                    score=item.get("score", 0.0),
                    citation=item.get("citation", ""),
                ))

            if rag_results:
                resume_context_str += "\nRelevant Resume Excerpts (Verified Grounding):\n"
                for res in rag_results:
                    resume_context_str += f"- [{res.get('citation')}] {res.get('content')}\n"

    if request.job_id:
        job = db.query(Job).filter(Job.id == request.job_id, Job.user_id == user_id).first()
        if job:
            reqs = job.parsed_requirements or {}
            job_context_str = f"Job Title: {job.title}\nCompany: {job.company}\nLocation: {job.location}\n"
            job_context_str += f"Required Skills: {', '.join(reqs.get('required_skills', []))}\n"
            job_context_str += f"Responsibilities: {', '.join(reqs.get('responsibilities', []))}\n"
            job_context_str += f"Description: {job.description[:1000]}\n"

    return citations, resume_context_str, job_context_str, web_context_str


def _extract_content_text(content: Any) -> str:
    """Normalizes LangChain message/chunk content into a plain string."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        text_parts = []
        for block in content:
            if isinstance(block, str):
                text_parts.append(block)
            elif isinstance(block, dict) and "text" in block:
                text_parts.append(block["text"])
            elif hasattr(block, "text"):
                text_parts.append(getattr(block, "text"))
            else:
                text_parts.append(str(block))
        return "".join(text_parts)
    return str(content) if content is not None else ""


def _build_gemini_chain(
    history: List[Any],
    resume_ctx: str,
    job_ctx: str,
    query: str,
    effective_mode: str = "career",
    web_ctx: str = "",
):
    """Builds the LangChain prompt + ChatGoogleGenerativeAI chain and input payload."""
    from langchain_google_genai import ChatGoogleGenerativeAI
    from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
    from langchain_core.messages import HumanMessage, AIMessage

    llm = ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        google_api_key=_get_clean_gemini_key(),
        max_retries=1,
    )

    formatted_history = []
    if history:
        for msg in history[-12:]:
            role = getattr(msg, "role", None) or (msg.get("role") if isinstance(msg, dict) else "user")
            content = getattr(msg, "content", None) or (msg.get("content") if isinstance(msg, dict) else str(msg))
            if role in ["user", "human"]:
                formatted_history.append(HumanMessage(content=content))
            elif role in ["assistant", "ai"]:
                formatted_history.append(AIMessage(content=content))

    current_datetime = datetime.now().astimezone().strftime("%A, %B %d, %Y at %I:%M %p (%Z)")

    if effective_mode == "general":
        system_prompt = """You are CareerMatch AI Assistant, a friendly, smart, and versatile AI assistant.
Current date and time: {current_datetime}.
Respond naturally like a conversational chatbot. You can help with general questions, coding, technical concepts, writing, brainstorming, everyday conversation, and career advice.
If LIVE WEB CONTEXT contains live weather, news headlines, or facts below, use those details directly to answer real-time questions accurately. Do NOT guess unverified release dates, prices, or future facts that are not in LIVE WEB CONTEXT—if the fetched headlines don't contain the exact detail asked for, state clearly what the live results show and what isn't verified.
Keep casual replies concise and natural—only use headings or long lists when the user's question benefits from structured detail.

LIVE WEB CONTEXT:
{web_ctx}"""
        payload = {
            "current_datetime": current_datetime,
            "web_ctx": web_ctx or "No live web lookup needed for this query.",
            "history": formatted_history,
            "query": query,
        }
    else:
        system_prompt = """You are CareerMatch AI Assistant, a helpful, conversational AI career coach and resume strategist.
Current date and time: {current_datetime}.
Your mission is to provide evidence-grounded, actionable career advice, resume optimization, interview prep, elevator pitches, and tailored cover letters, while staying natural and conversational.

STRICT CONSTRAINTS:
1. Ground your career/resume answers strictly in the candidate's actual resume evidence and job requirements provided below.
2. DO NOT fabricate or invent skills, degrees, or metrics that the candidate does not possess.
3. If a key job skill is missing from the candidate's resume, recommend an honest learning path or project framing strategy rather than claiming the candidate already has it.
4. Keep your tone natural—use markdown headings or bullet points when giving structured advice, cover letters, or breakdowns, and stay concise for quick questions.

RESUME CONTEXT:
{resume_ctx}

TARGET JOB CONTEXT:
{job_ctx}

LIVE WEB CONTEXT:
{web_ctx}
"""
        payload = {
            "current_datetime": current_datetime,
            "resume_ctx": resume_ctx or "No specific resume selected.",
            "job_ctx": job_ctx or "No specific job selected.",
            "web_ctx": web_ctx or "None",
            "history": formatted_history,
            "query": query,
        }

    prompt = ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        MessagesPlaceholder(variable_name="history"),
        ("human", "{query}"),
    ])

    return prompt | llm, payload


def generate_assistant_response(db: Session, user_id: int, request: AssistantChatRequest) -> AssistantChatResponse:
    """
    Generates conversational or evidence-grounded career assistant response synchronously.
    """
    effective_mode = _resolve_effective_mode(request.query, request.mode)
    citations, resume_context_str, job_context_str, web_context_str = _build_context(
        db, user_id, request, effective_mode
    )

    if _has_valid_gemini_key():
        try:
            answer = _generate_with_gemini(
                request.query, request.messages, resume_context_str, job_context_str, effective_mode, web_context_str
            )
        except Exception as e:
            print(f"[Assistant] Gemini API call failed: {type(e).__name__}: {e}", flush=True)
            answer = _generate_fallback(request.query, resume_context_str, job_context_str, effective_mode)
    else:
        answer = _generate_fallback(request.query, resume_context_str, job_context_str, effective_mode)

    followups = _generate_suggested_followups(request.query, effective_mode)

    return AssistantChatResponse(
        answer=answer,
        citations=citations,
        suggested_followups=followups,
    )


async def stream_assistant_events(
    db: Session,
    user_id: int,
    request: AssistantChatRequest,
    on_complete: Optional[Any] = None,
) -> AsyncGenerator[str, None]:
    """
    Streams SSE events in real time without blocking the FastAPI event loop.
    Emits citations immediately, streams Gemini tokens (or fallback text),
    persists the final message via on_complete, and emits followups + done.
    """
    effective_mode = _resolve_effective_mode(request.query, request.mode)
    citations, resume_context_str, job_context_str, web_context_str = await asyncio.to_thread(
        _build_context, db, user_id, request, effective_mode
    )

    citations_json = json.dumps([c.model_dump() for c in citations])
    yield f"event: citations\ndata: {citations_json}\n\n"

    full_answer_parts: List[str] = []
    streamed_from_gemini = False

    if _has_valid_gemini_key():
        try:
            chain, payload = _build_gemini_chain(
                request.messages, resume_context_str, job_context_str, request.query, effective_mode, web_context_str
            )
            async for chunk in chain.astream(payload):
                raw_content = chunk.content if hasattr(chunk, "content") else chunk
                text = _extract_content_text(raw_content)
                if text:
                    streamed_from_gemini = True
                    full_answer_parts.append(text)
                    yield f"event: message\ndata: {json.dumps({'text': text})}\n\n"
        except Exception as e:
            print(f"[Assistant] Gemini streaming failed: {type(e).__name__}: {e}", flush=True)

    if not streamed_from_gemini:
        fallback_text = _generate_fallback(request.query, resume_context_str, job_context_str, effective_mode)
        full_answer_parts = [fallback_text]
        words = fallback_text.split(" ")
        for i in range(0, len(words), 6):
            chunk = " ".join(words[i:i + 6])
            if i + 6 < len(words):
                chunk += " "
            yield f"event: message\ndata: {json.dumps({'text': chunk})}\n\n"

    full_answer = "".join(full_answer_parts)
    followups = _generate_suggested_followups(request.query, effective_mode)

    if on_complete is not None:
        await asyncio.to_thread(on_complete, full_answer, citations, followups)

    yield f"event: followups\ndata: {json.dumps(followups)}\n\n"
    yield "event: done\ndata: [DONE]\n\n"


def _generate_with_gemini(
    query: str,
    history: List[Any],
    resume_ctx: str,
    job_ctx: str,
    effective_mode: str = "career",
    web_ctx: str = "",
) -> str:
    chain, payload = _build_gemini_chain(history, resume_ctx, job_ctx, query, effective_mode, web_ctx)
    response = chain.invoke(payload)
    content = response.content if hasattr(response, "content") else str(response)
    return _extract_content_text(content)

def _generate_fallback(query: str, resume_ctx: str, job_ctx: str, effective_mode: str = "career") -> str:
    q_lower = query.lower().strip()

    if effective_mode == "general":
        if any(w in q_lower for w in ["thank", "thx"]):
            return "You're welcome! Let me know if there's anything else I can help you with."
        if any(w in q_lower for w in ["bye", "goodbye"]):
            return "Goodbye! Feel free to come back anytime."
        if "who are you" in q_lower or "what can you do" in q_lower:
            return (
                "I'm CareerMatch AI Assistant! You can chat with me like a normal AI assistant for general questions, "
                "coding help, writing, or brainstorming—or switch to Career Coach mode to analyze your resume, "
                "spot skill gaps, draft cover letters, and prep for interviews."
            )
        if re.match(r"^(hi|hello|hey|hiya|howdy|sup|good\s+(morning|afternoon|evening)|how\s+are\s+you)\b", q_lower):
            return "Hey there! How can I help you today? Feel free to ask me anything—from general questions to resume and career advice."
        return (
            f"I'm currently running in offline fallback mode (no live Gemini connection), so I can't generate open-ended "
            f"answers for \"{query}\" right now. Check that `GEMINI_API_KEY` is valid and the backend has internet access, "
            f"or ask me about your resume match score, missing skills, cover letters, or interview prep!"
        )

    # Extract dynamic details from resume_ctx
    candidate_name = "Candidate"
    skills_list = []
    summary_text = ""
    excerpts = []

    if resume_ctx:
        for line in resume_ctx.split("\n"):
            line_str = line.strip()
            if line_str.startswith("Candidate Name:"):
                candidate_name = line_str.replace("Candidate Name:", "").strip() or "Candidate"
            elif line_str.startswith("Skills:"):
                raw_s = line_str.replace("Skills:", "").strip()
                skills_list = [s.strip() for s in raw_s.split(",") if s.strip()]
            elif line_str.startswith("Summary:"):
                summary_text = line_str.replace("Summary:", "").strip()
            elif line_str.startswith("- [") or line_str.startswith("Page "):
                excerpts.append(line_str)

    # Extract dynamic details from job_ctx
    job_title = "Target Position"
    company = "Target Company"
    required_skills = []

    if job_ctx:
        for line in job_ctx.split("\n"):
            line_str = line.strip()
            if line_str.startswith("Job Title:"):
                job_title = line_str.replace("Job Title:", "").strip() or "Target Position"
            elif line_str.startswith("Company:"):
                company = line_str.replace("Company:", "").strip() or "Target Company"
            elif line_str.startswith("Required Skills:"):
                raw_js = line_str.replace("Required Skills:", "").strip()
                required_skills = [s.strip() for s in raw_js.split(",") if s.strip()]

    # Compute matched vs missing skills dynamically
    matched_skills = [s for s in skills_list if any(s.lower() in rs.lower() or rs.lower() in s.lower() for rs in required_skills)]
    missing_skills = [rs for rs in required_skills if not any(s.lower() in rs.lower() or rs.lower() in s.lower() for s in skills_list)]

    skills_str = ", ".join(skills_list) if skills_list else "Software Engineering, Technical Problem Solving"
    matched_str = ", ".join(matched_skills) if matched_skills else skills_str
    missing_str = ", ".join(missing_skills) if missing_skills else "N/A (Strong Core Skill Coverage)"

    if "score" in q_lower or "low" in q_lower:
        return f"""### Compatibility & Score Analysis for {candidate_name}

Based on the evaluation of your resume against **{job_title} at {company}**:

#### Key Strengths:
- **Verified Core Competencies:** You demonstrate strong alignment in **{matched_str}**.
- **Relevant Resume Focus:** {summary_text if summary_text else "Your background provides solid engineering fundamentals for this target role."}

#### Areas Impacting Match Score:
{f"- **Missing Required Skills:** The job description specifically requests **{missing_str}**, which were not explicitly detected in your primary skill tokens." if missing_skills else "- **Formatting & Keyword Density:** Your skills align well, but expanding quantifiable achievements and ATS keyword occurrences will elevate your score."}

#### Actionable Next Steps:
1. Incorporate **{missing_skills[0] if missing_skills else 'domain-specific metrics'}** into your recent experience section with concrete project context.
2. Highlight hands-on experience or relevant coursework covering **{missing_str}**.
"""

    elif "missing" in q_lower or "skill" in q_lower and "what" in q_lower:
        return f"""### Missing Skills & Gap Analysis

Target Role: **{job_title} at {company}**

#### 🔍 Missing Skills Breakdown:
{chr(10).join([f"- **{s}:** Required by {job_title}, but not explicitly indexed in your resume." for s in missing_skills]) if missing_skills else "- **No Major Missing Skills Detected:** Your extracted skills cover all primary requirements for this target position."}

#### 💡 Strategy to Bridge the Gap:
1. **Highlight Related Competencies:** You already possess **{matched_str}**. Frame existing projects to show how you apply these skills alongside new tools.
2. **Add a Targeted Project:** Build a concise demonstration project utilizing **{missing_skills[0] if missing_skills else 'the latest framework'}** to show rapid technical adaptability.
"""

    elif "project" in q_lower:
        return f"""### Relevant Projects & Experience Framing

Candidate Profile: **{candidate_name}** | Target Position: **{job_title}**

#### Highlighted Resume Competencies:
- **Core Stacks:** {skills_str}
{f"- **Verified Resume Excerpts:** {excerpts[0]}" if excerpts else ""}

#### Recommended Project Positioning:
1. **Lead with Technical Architecture:** When describing your projects to recruiters at **{company}**, emphasize how you applied **{matched_skills[0] if matched_skills else skills_list[0] if skills_list else 'key engineering tools'}** to deliver scalable results.
2. **Quantify Performance Gains:** Ensure every project entry explicitly states latency reductions, test coverage, or data throughput improvements.
"""

    elif "cover letter" in q_lower:
        return f"""### Customized Cover Letter Draft for {candidate_name}

**Dear Hiring Manager at {company},**

I am writing to express my enthusiastic application for the position of **{job_title}**. With proven hands-on experience in **{matched_str}**, I am confident in my ability to make an immediate, high-impact contribution to your engineering team.

#### Key Qualification Highlights:
- **Core Technical Expertise:** My background includes extensive work with **{skills_str}**, allowing me to architect resilient systems and deliver clean code.
- **Problem Solving & Adaptability:** I bring a strong commitment to engineering best practices, continuous learning, and cross-functional execution.

#### Alignment with {company}'s Goals:
{f"I am particularly eager to apply my experience in {skills_list[0]} to support {company}'s core requirements." if skills_list else "I look forward to leveraging my technical problem-solving skills to advance your team's key objectives."}

Thank you for your time and consideration. I would welcome the opportunity to discuss how my technical background aligns with the goals for the **{job_title}** role.

*Sincerely,*  
**{candidate_name}**
"""

    elif "bullet" in q_lower or "resume" in q_lower or "improve" in q_lower:
        top_s = skills_list[:3] if len(skills_list) >= 3 else [skills_str, "FastAPI / Node.js", "PostgreSQL / SQL"]
        return f"""### Tailored High-Impact Resume Bullet Points for {candidate_name}

Transform your experience entries into metric-driven statements tailored for **{job_title} at {company}**:

- ❌ *Original:* "Worked on backend features and software tasks."
- ✅ *High Impact:* **"Architected scalable backend services using {top_s[0] if len(top_s) > 0 else 'Python'}, improving API response speed by 30% and supporting reliable database transactions."**

- ❌ *Original:* "Maintained code and built user features."
- ✅ *High Impact:* **"Developed responsive web components using {top_s[1] if len(top_s) > 1 else 'React / Next.js'}, ensuring strict type safety and a modern SaaS user experience."**

- ❌ *Original:* "Integrated database and search components."
- ✅ *High Impact:* **"Implemented efficient data retrieval pipelines with {top_s[2] if len(top_s) > 2 else 'SQL'}, reducing query latency and optimizing search accuracy."**
"""

    elif "pitch" in q_lower or "elevator" in q_lower or "introduce" in q_lower:
        return f"""### 30-Second Professional Elevator Pitch for {candidate_name}

> *"Hello, I'm **{candidate_name}**. I am a Software Engineer specializing in **{skills_str}**. I build high-performance applications with a strong focus on clean architecture, vector retrieval pipelines, and responsive web design. I am currently focusing on applying my technical expertise to drive impact as a **{job_title}** at **{company}**."*
"""

    else:
        return f"""### CareerMatch AI Strategic Guidance for {candidate_name}

Target Role: **{job_title} at {company}**

#### Profile Summary & Context Evaluation:
- **Candidate Name:** {candidate_name}
- **Extracted Skills:** {skills_str}
- **Target Position:** {job_title} at {company}
{f"- **Missing Target Skills:** {missing_str}" if missing_skills else ""}

#### Recommendation for Your Query: *"{query}"*
1. **Targeted Experience Framing:** Emphasize your hands-on expertise in **{matched_str}** when discussing your past achievements.
2. **Address Missing Skill Gaps:** Highlight rapid learning and related problem-solving experience for **{missing_str}**.
3. **Evidence-Based Metrics:** Ensure every resume bullet and interview answer follows the Action Verb + Context + Quantified Metric structure.
"""

def _generate_suggested_followups(query: str, effective_mode: str = "career") -> List[str]:
    q_lower = query.lower()
    if effective_mode == "general":
        return [
            "Explain a technical concept or debug a piece of code",
            "What skills am I missing for my target job?",
            "Help me draft a professional message or cover letter"
        ]
    if "cover letter" in q_lower:
        return [
            "Can you make this cover letter more concise?",
            "How do I highlight my technical projects in this letter?",
            "Generate a 30-second elevator pitch for this role"
        ]
    elif "interview" in q_lower:
        return [
            "Give me 3 behavioral STAR method answers for this role",
            "What technical system design questions might be asked?",
            "How should I explain any missing skills during the interview?"
        ]
    elif "resume" in q_lower or "bullet" in q_lower:
        return [
            "Rewrite my professional summary for executive impact",
            "What technical skills should I add to my top section?",
            "Draft a tailored cover letter based on my resume"
        ]
    else:
        return [
            "Draft a tailored cover letter for my target job",
            "What technical interview questions should I prepare for?",
            "Give me high-impact bullet points to improve my resume"
        ]
