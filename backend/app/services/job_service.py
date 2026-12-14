import json
import re
from typing import Dict, Any, List
from app.core.config import settings
from app.schemas.job import JobRequirements

def extract_structured_job_requirements(description: str) -> JobRequirements:
    """
    Parses raw job description text into structured JobRequirements.
    Uses Google Gemini API if GEMINI_API_KEY is configured,
    otherwise uses intelligent rule-assisted fallback extraction.
    """
    if settings.GEMINI_API_KEY:
        try:
            return _extract_requirements_with_gemini(description)
        except Exception as e:
            print(f"[LLM] Gemini job parsing failed, using fallback parser: {e}")
            return _fallback_job_extraction(description)
    else:
        return _fallback_job_extraction(description)

def _extract_requirements_with_gemini(description: str) -> JobRequirements:
    from langchain_google_genai import ChatGoogleGenerativeAI
    from langchain_core.prompts import PromptTemplate

    llm = ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        google_api_key=settings.GEMINI_API_KEY,
        max_retries=1,
    )

    prompt_text = """You are an expert technical recruiter. Analyze the following job description and extract structured requirements into a strictly valid JSON object matching the schema below.

SCHEMA:
{{
  "required_skills": ["Must-have skill 1", "Must-have skill 2"],
  "preferred_skills": ["Nice-to-have skill 1", "Nice-to-have skill 2"],
  "responsibilities": ["Responsibility 1", "Responsibility 2"],
  "experience_requirements": "e.g. 3+ years experience with Full Stack Web Development",
  "education_requirements": "e.g. Bachelor's degree in Computer Science or equivalent",
  "keywords": ["Keyword1", "Keyword2"],
  "domain_knowledge": ["Domain1", "Domain2"],
  "tools_technologies": ["Tool1", "Tool2"]
}}

JOB DESCRIPTION:
{job_description}

OUTPUT ONLY VALID JSON:"""

    prompt = PromptTemplate.from_template(prompt_text)
    chain = prompt | llm

    response = chain.invoke({"job_description": description})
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
    return JobRequirements.model_validate(data)

def _fallback_job_extraction(description: str) -> JobRequirements:
    """
    Intelligent fallback parser for extracting job requirements when LLM API key is unconfigured.
    """
    lines = [l.strip() for l in description.split("\n") if l.strip()]

    # Skill detection
    tech_keywords = [
        "Python", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", 
        "FastAPI", "Express", "HTML", "CSS", "Tailwind", "SQL", "PostgreSQL", 
        "MongoDB", "Docker", "Kubernetes", "AWS", "Git", "REST API", "GraphQL",
        "LangChain", "LLM", "PyTorch", "TensorFlow", "C++", "Java", "Go", "Alembic"
    ]
    detected_skills = [kw for kw in tech_keywords if re.search(r'\b' + re.escape(kw) + r'\b', description, re.IGNORECASE)]

    # Experience heuristic
    exp_match = re.search(r'(\d+\+?\s*(?:-\s*\d+\s*)?(?:years?|yrs?).*?(?:experience|dev|engineering)?)', description, re.IGNORECASE)
    experience_req = exp_match.group(0) if exp_match else "3+ years of relevant software development experience"

    # Education heuristic
    edu_match = re.search(r'(bachelor|master|degree|bs|ms|phd|computer science|engineering)', description, re.IGNORECASE)
    education_req = "Bachelor's degree in Computer Science or related technical field" if edu_match else "Degree or equivalent practical experience"

    # Responsibilities heuristic
    responsibilities = [
        l.lstrip("-•*").strip() for l in lines 
        if any(w in l.lower() for w in ["build", "develop", "maintain", "design", "create", "lead", "manage", "implement"])
    ][:5]

    if not responsibilities:
        responsibilities = [
            "Develop, test, and maintain high quality software features.",
            "Collaborate with cross-functional team members to deliver product capabilities."
        ]

    return JobRequirements(
        required_skills=detected_skills[:5] if detected_skills else ["Software Engineering", "Problem Solving", "REST API"],
        preferred_skills=detected_skills[5:] if len(detected_skills) > 5 else ["Cloud Architecture", "CI/CD Pipeline"],
        responsibilities=responsibilities,
        experience_requirements=experience_req,
        education_requirements=education_req,
        keywords=detected_skills[:8],
        domain_knowledge=["Software Development", "Web Infrastructure"],
        tools_technologies=detected_skills
    )
