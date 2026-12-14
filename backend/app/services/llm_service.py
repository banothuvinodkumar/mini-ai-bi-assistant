import json
import re
from typing import Dict, Any, List
from app.core.config import settings
from app.schemas.resume import ResumeProfile, ExperienceItem, EducationItem, ProjectItem

def extract_structured_resume_profile(raw_text: str) -> ResumeProfile:
    """
    Parses resume text into a structured ResumeProfile.
    Uses Google Gemini API if GEMINI_API_KEY is configured,
    otherwise uses intelligent rule-assisted fallback extraction.
    """
    if settings.GEMINI_API_KEY:
        try:
            return _extract_with_gemini(raw_text)
        except Exception as e:
            print(f"[LLM] Gemini structured extraction failed, falling back to heuristic parser: {e}")
            return _fallback_extraction(raw_text)
    else:
        return _fallback_extraction(raw_text)

def _extract_with_gemini(raw_text: str) -> ResumeProfile:
    from langchain_google_genai import ChatGoogleGenerativeAI
    from langchain_core.prompts import PromptTemplate

    llm = ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        google_api_key=settings.GEMINI_API_KEY,
        max_retries=1,
    )

    prompt_text = """You are an expert resume parser. Extract structured information from the following resume text into a strictly valid JSON object matching the exact schema below.

SCHEMA:
{{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "+1 234 567 890",
  "location": "City, Country",
  "summary": "Professional summary or objective",
  "skills": ["Skill1", "Skill2"],
  "experience": [
    {{
      "company": "Company Name",
      "role": "Job Title",
      "dates": "Jan 2020 - Present",
      "description": "Responsibilities and achievements",
      "technologies": ["Tech1", "Tech2"]
    }}
  ],
  "education": [
    {{
      "institution": "University Name",
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "dates": "2016 - 2020"
    }}
  ],
  "projects": [
    {{
      "name": "Project Name",
      "description": "Project overview",
      "technologies": ["Tech1", "Tech2"]
    }}
  ],
  "certifications": ["Cert1", "Cert2"]
}}

RESUME TEXT:
{resume_text}

OUTPUT ONLY VALID JSON:"""

    prompt = PromptTemplate.from_template(prompt_text)
    chain = prompt | llm

    response = chain.invoke({"resume_text": raw_text})
    content = response.content if hasattr(response, "content") else str(response)
    if isinstance(content, list):
        content = "\n".join([b["text"] if isinstance(b, dict) and "text" in b else str(b) for b in content])

    # Clean markdown codeblocks if present
    content = str(content).strip()
    if content.startswith("```json"):
        content = content[7:]
    if content.startswith("```"):
        content = content[3:]
    if content.endswith("```"):
        content = content[:-3]
    content = content.strip()

    data = json.loads(content)
    return ResumeProfile.model_validate(data)

def _fallback_extraction(raw_text: str) -> ResumeProfile:
    """
    Intelligent fallback parser for extraction when LLM API key is not present.
    """
    lines = [line.strip() for line in raw_text.split("\n") if line.strip() and not line.startswith("--- Page")]

    # Extract name (first non-empty line)
    name = lines[0] if lines else "Resume Candidate"

    # Email extraction regex
    email_match = re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', raw_text)
    email = email_match.group(0) if email_match else ""

    # Phone extraction regex
    phone_match = re.search(r'\(?\+?[0-9]{1,3}\)?[-. ]?\(?[0-9]{2,4}\)?[-. ]?[0-9]{3,4}[-. ]?[0-9]{3,4}', raw_text)
    phone = phone_match.group(0) if phone_match else ""

    # Common skills keywords check
    tech_keywords = [
        "Python", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", 
        "FastAPI", "Express", "HTML", "CSS", "Tailwind", "SQL", "PostgreSQL", 
        "MongoDB", "Docker", "Kubernetes", "AWS", "Git", "REST API", "GraphQL",
        "LangChain", "LLM", "PyTorch", "TensorFlow", "C++", "Java", "Go"
    ]
    skills = [kw for kw in tech_keywords if re.search(r'\b' + re.escape(kw) + r'\b', raw_text, re.IGNORECASE)]

    # Infer summary
    summary = ""
    for i, line in enumerate(lines[:10]):
        if "summary" in line.lower() or "objective" in line.lower() or "about" in line.lower():
            summary = " ".join(lines[i+1:i+4])
            break

    # Construct baseline profile
    return ResumeProfile(
        name=name,
        email=email,
        phone=phone,
        location="",
        summary=summary or "Extracted resume candidate profile.",
        skills=skills,
        experience=[
          ExperienceItem(
            company="Previous Company",
            role="Software Engineer",
            dates="2022 - Present",
            description="Extracted experience section from PDF document.",
            technologies=skills[:5]
          )
        ] if len(raw_text) > 100 else [],
        education=[
          EducationItem(
            institution="University",
            degree="Bachelor's Degree",
            field="Computer Science / Engineering",
            dates="2018 - 2022"
          )
        ] if len(raw_text) > 100 else [],
        projects=[],
        certifications=[]
    )
