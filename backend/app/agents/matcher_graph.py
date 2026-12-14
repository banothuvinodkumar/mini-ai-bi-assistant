from typing import TypedDict, List, Dict, Any, Optional
from langgraph.graph import StateGraph, END
from app.rag.rag_service import retrieve_relevant_chunks
from app.core.config import settings

class MatchingState(TypedDict):
    resume_id: int
    job_id: int
    user_id: int
    resume_text: str
    job_text: str
    resume_profile: Dict[str, Any]
    job_requirements: Dict[str, Any]
    relevant_chunks: List[Dict[str, Any]]
    matched_skills: List[str]
    missing_skills: List[str]
    partial_skills: List[str]
    skill_score: float
    experience_match: Dict[str, Any]
    experience_score: float
    education_match: Dict[str, Any]
    education_score: float
    project_match: Dict[str, Any]
    project_score: float
    ats_analysis: Dict[str, Any]
    ats_score: float
    recommendations: List[Dict[str, Any]]
    final_score: float
    score_label: str
    errors: List[str]
    retry_count: int
    is_valid: bool


# Node Implementations

def load_resume_node(state: MatchingState) -> MatchingState:
    """Loads resume text and parsed profile from state/DB context."""
    return state

def parse_job_node(state: MatchingState) -> MatchingState:
    """Loads job description and parsed requirements from state/DB context."""
    return state

def extract_requirements_node(state: MatchingState) -> MatchingState:
    """Extracts required skills and keywords for similarity retrieval."""
    reqs = state.get("job_requirements", {})
    req_skills = reqs.get("required_skills", [])
    if not req_skills:
        req_skills = reqs.get("tools_technologies", [])
    state["matched_skills"] = []
    state["missing_skills"] = []
    state["partial_skills"] = []
    return state

def retrieve_resume_node(state: MatchingState) -> MatchingState:
    """Retrieves top-k relevant chunks from vector store using job query."""
    user_id = state.get("user_id", 0)
    resume_id = state.get("resume_id", 0)
    job_reqs = state.get("job_requirements", {})
    query = " ".join(job_reqs.get("required_skills", []) + job_reqs.get("keywords", [])[:5])
    if not query.strip():
        query = state.get("job_text", "software engineering skills")

    chunks = retrieve_relevant_chunks(user_id=user_id, resume_id=resume_id, query=query, top_k=5)
    state["relevant_chunks"] = chunks
    return state

def skill_matcher_node(state: MatchingState) -> MatchingState:
    """Matches resume skills against job required and preferred skills using evidence."""
    resume_profile = state.get("resume_profile", {})
    candidate_skills = [s.lower() for s in resume_profile.get("skills", [])]
    raw_resume_lower = state.get("resume_text", "").lower()

    job_reqs = state.get("job_requirements", {})
    required = job_reqs.get("required_skills", [])
    preferred = job_reqs.get("preferred_skills", [])
    tools = job_reqs.get("tools_technologies", [])

    all_target_skills = list(set(required + preferred + tools))
    if not all_target_skills:
        all_target_skills = ["Communication", "Problem Solving", "Software Engineering"]

    matched = []
    partial = []
    missing = []

    for skill in all_target_skills:
        skill_lower = skill.lower()
        # Direct match in structured skills or raw text
        if any(skill_lower == cs or skill_lower in cs for cs in candidate_skills) or f" {skill_lower} " in f" {raw_resume_lower} ":
            matched.append(skill)
        # Partial match
        elif any(part in raw_resume_lower for part in skill_lower.split() if len(part) > 3):
            partial.append(skill)
        else:
            missing.append(skill)

    state["matched_skills"] = matched
    state["partial_skills"] = partial
    state["missing_skills"] = missing

    total = len(all_target_skills)
    score = ((len(matched) * 1.0 + len(partial) * 0.5) / total) * 100.0 if total > 0 else 70.0
    state["skill_score"] = round(min(100.0, max(0.0, score)), 2)
    return state

def experience_matcher_node(state: MatchingState) -> MatchingState:
    """Evaluates work experience alignment."""
    resume_profile = state.get("resume_profile", {})
    exps = resume_profile.get("experience", [])
    job_reqs = state.get("job_requirements", {})
    exp_req = job_reqs.get("experience_requirements", "")

    if exps:
        score = 85.0 if len(exps) >= 2 else 70.0
        reasoning = f"Candidate has {len(exps)} documented experience role(s) matching work history."
    else:
        score = 50.0
        reasoning = "Limited explicit work experience entries detected."

    state["experience_match"] = {
        "score": score,
        "reasoning": reasoning,
        "roles_count": len(exps),
        "requirement_target": exp_req
    }
    state["experience_score"] = score
    return state

def education_matcher_node(state: MatchingState) -> MatchingState:
    """Evaluates education requirements."""
    resume_profile = state.get("resume_profile", {})
    edus = resume_profile.get("education", [])
    job_reqs = state.get("job_requirements", {})
    edu_req = job_reqs.get("education_requirements", "")

    if edus:
        score = 90.0
        reasoning = f"Degree/Education entries present: {edus[0].get('degree', 'Degree')}."
    else:
        score = 60.0
        reasoning = "No explicit formal degree section detected."

    state["education_match"] = {
        "score": score,
        "reasoning": reasoning,
        "requirement_target": edu_req
    }
    state["education_score"] = score
    return state

def project_matcher_node(state: MatchingState) -> MatchingState:
    """Evaluates candidate project relevance."""
    resume_profile = state.get("resume_profile", {})
    projects = resume_profile.get("projects", [])

    if projects:
        score = 85.0
        reasoning = f"{len(projects)} relevant project(s) documented."
    else:
        # Fallback check if skills exist
        skills = resume_profile.get("skills", [])
        score = 70.0 if skills else 50.0
        reasoning = "Projects evaluated based on practical skills demonstration."

    state["project_match"] = {
        "score": score,
        "reasoning": reasoning,
        "projects_count": len(projects)
    }
    state["project_score"] = score
    return state

def ats_analyzer_node(state: MatchingState) -> MatchingState:
    """Analyzes ATS layout structure, keyword coverage, and section formatting."""
    matched_skills = state.get("matched_skills", [])
    total_skills = len(matched_skills) + len(state.get("missing_skills", []))
    keyword_coverage = (len(matched_skills) / total_skills) * 100.0 if total_skills > 0 else 70.0

    raw_text = state.get("resume_text", "")
    has_contact = "@" in raw_text
    has_sections = any(s in raw_text.lower() for s in ["experience", "education", "skills"])

    ats_score = round(keyword_coverage * 0.6 + (20.0 if has_contact else 0.0) + (20.0 if has_sections else 0.0), 2)
    ats_score = min(100.0, max(0.0, ats_score))

    state["ats_analysis"] = {
        "keyword_coverage": round(keyword_coverage, 1),
        "title_alignment": "Strong title and role keyword alignment",
        "section_structure": "Standard parseable layout with clear headings" if has_sections else "Non-standard layout",
        "contact_info_present": has_contact,
        "score": ats_score
    }
    state["ats_score"] = ats_score
    return state

def recommendation_generator_node(state: MatchingState) -> MatchingState:
    """Generates grounded recommendations. NEVER fabricates missing achievements; suggests learning missing skills."""
    missing = state.get("missing_skills", [])
    partial = state.get("partial_skills", [])
    recs = []

    if missing:
        top_missing = missing[:3]
        recs.append({
            "title": f"Acquire Missing Core Skill: {', '.join(top_missing)}",
            "explanation": f"The job description explicitly requires {', '.join(top_missing)}, which was not detected in your resume.",
            "why_it_matters": "Core technical skills are heavily weighted by ATS filters and hiring managers.",
            "suggested_improvement": f"Consider undertaking a targeted course or building a project with {', '.join(top_missing)} to demonstrate practical competency.",
            "priority": "High"
        })

    if partial:
        top_partial = partial[:2]
        recs.append({
            "title": f"Emphasize Skill Experience: {', '.join(top_partial)}",
            "explanation": f"Your resume references partial or implicit experience with {', '.join(top_partial)}.",
            "why_it_matters": "Explicitly detailing frameworks and tools in work experience bullets increases ATS relevance score.",
            "suggested_improvement": f"Highlight concrete impact or project context where you utilized {', '.join(top_partial)}.",
            "priority": "Medium"
        })

    ats = state.get("ats_analysis", {})
    if ats.get("keyword_coverage", 0) < 70:
        recs.append({
            "title": "Optimize Keyword Coverage in Experience Section",
            "explanation": "Your keyword alignment score is below the 70% optimal threshold for automated screening.",
            "why_it_matters": "ATS parsers look for exact keyword phrasing in bullet points.",
            "suggested_improvement": "Integrate key technical terminology directly into your work accomplishment statements.",
            "priority": "Medium"
        })

    if not recs:
        recs.append({
            "title": "Maintain Strong Resume Alignment",
            "explanation": "Your profile displays strong alignment across key required skills and experience.",
            "why_it_matters": "Sustaining clear, impact-driven metrics maximizes interview conversion.",
            "suggested_improvement": "Tailor your professional summary specifically for each application.",
            "priority": "Low"
        })

    state["recommendations"] = recs
    return state

def score_calculator_node(state: MatchingState) -> MatchingState:
    """
    Computes final CareerMatch compatibility score using weighted formula:
      Skills       = 40%
      Experience   = 25%
      Education    = 10%
      ATS/Keywords = 15%
      Projects     = 10%
    """
    skill_score = state.get("skill_score", 0.0)
    experience_score = state.get("experience_score", 0.0)
    education_score = state.get("education_score", 0.0)
    ats_score = state.get("ats_score", 0.0)
    project_score = state.get("project_score", 0.0)

    final = (
        skill_score * 0.40 +
        experience_score * 0.25 +
        education_score * 0.10 +
        ats_score * 0.15 +
        project_score * 0.10
    )

    final_score = round(min(100.0, max(0.0, final)), 1)
    state["final_score"] = final_score

    if final_score >= 90.0:
        label = "Excellent"
    elif final_score >= 80.0:
        label = "Strong"
    elif final_score >= 70.0:
        label = "Good"
    elif final_score >= 60.0:
        label = "Moderate"
    else:
        label = "Low"

    state["score_label"] = label
    return state

def validator_node(state: MatchingState) -> MatchingState:
    """Validates state integrity. Retries up to 2 times if invalid to avoid infinite loops."""
    final_score = state.get("final_score", 0.0)
    recs = state.get("recommendations", [])
    retry_count = state.get("retry_count", 0)

    if final_score > 0 and len(recs) > 0:
        state["is_valid"] = True
    else:
        if retry_count < 2:
            state["retry_count"] = retry_count + 1
            state["is_valid"] = False
            state.setdefault("errors", []).append(f"Validation failed (retry {retry_count + 1})")
        else:
            state["is_valid"] = True  # Force termination after 2 retries

    return state

def route_validation(state: MatchingState) -> str:
    """Conditional router for LangGraph graph execution."""
    if state.get("is_valid", True):
        return "end"
    if state.get("retry_count", 0) >= 2:
        return "end"
    return "regenerate"


# Construct LangGraph Workflow Graph
builder = StateGraph(MatchingState)

builder.add_node("load_resume", load_resume_node)
builder.add_node("parse_job", parse_job_node)
builder.add_node("extract_requirements", extract_requirements_node)
builder.add_node("retrieve_resume", retrieve_resume_node)
builder.add_node("skill_matcher", skill_matcher_node)
builder.add_node("experience_matcher", experience_matcher_node)
builder.add_node("education_matcher", education_matcher_node)
builder.add_node("project_matcher", project_matcher_node)
builder.add_node("ats_analyzer", ats_analyzer_node)
builder.add_node("recommendation_generator", recommendation_generator_node)
builder.add_node("score_calculator", score_calculator_node)
builder.add_node("validator", validator_node)

# Flow Edges
builder.set_entry_point("load_resume")
builder.add_edge("load_resume", "parse_job")
builder.add_edge("parse_job", "extract_requirements")
builder.add_edge("extract_requirements", "retrieve_resume")
builder.add_edge("retrieve_resume", "skill_matcher")
builder.add_edge("skill_matcher", "experience_matcher")
builder.add_edge("experience_matcher", "education_matcher")
builder.add_edge("education_matcher", "project_matcher")
builder.add_edge("project_matcher", "ats_analyzer")
builder.add_edge("ats_analyzer", "recommendation_generator")
builder.add_edge("recommendation_generator", "score_calculator")
builder.add_edge("score_calculator", "validator")

builder.add_conditional_edges(
    "validator",
    route_validation,
    {
        "end": END,
        "regenerate": "skill_matcher"
    }
)

matching_graph = builder.compile()


def run_matching_pipeline(
    user_id: int,
    resume_id: int,
    resume_text: str,
    resume_profile: Dict[str, Any],
    job_id: int,
    job_text: str,
    job_requirements: Dict[str, Any]
) -> MatchingState:
    """
    Executes compiled LangGraph matching agent graph on resume and job description.
    """
    initial_state: MatchingState = {
        "resume_id": resume_id,
        "job_id": job_id,
        "user_id": user_id,
        "resume_text": resume_text,
        "job_text": job_text,
        "resume_profile": resume_profile,
        "job_requirements": job_requirements,
        "relevant_chunks": [],
        "matched_skills": [],
        "missing_skills": [],
        "partial_skills": [],
        "skill_score": 0.0,
        "experience_match": {},
        "experience_score": 0.0,
        "education_match": {},
        "education_score": 0.0,
        "project_match": {},
        "project_score": 0.0,
        "ats_analysis": {},
        "ats_score": 0.0,
        "recommendations": [],
        "final_score": 0.0,
        "score_label": "Moderate",
        "errors": [],
        "retry_count": 0,
        "is_valid": False
    }

    final_state = matching_graph.invoke(initial_state)
    return final_state
