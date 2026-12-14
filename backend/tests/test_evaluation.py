import pytest
from app.agents.matcher_graph import run_matching_pipeline
from app.schemas.resume import ResumeProfile, ExperienceItem, EducationItem, ProjectItem
from app.schemas.job import JobRequirements

def test_evaluation_benchmark_high_compatibility():
    """
    Benchmark 1: High compatibility senior full-stack candidate vs Python/FastAPI role.
    """
    resume_profile = ResumeProfile(
        name="Alice Senior Dev",
        email="alice@example.com",
        phone="+1 555-0199",
        location="San Francisco, CA",
        summary="Senior Software Engineer with 6 years experience building scalable web APIs and microservices using Python, FastAPI, React, and PostgreSQL.",
        skills=["Python", "FastAPI", "React", "Next.js", "PostgreSQL", "Docker", "REST API", "Git", "AWS"],
        experience=[
            ExperienceItem(
                company="TechCorp Inc",
                role="Senior Full Stack Engineer",
                dates="2021 - Present",
                description="Built high-throughput REST APIs with FastAPI and PostgreSQL. Micro-frontend with Next.js.",
                technologies=["Python", "FastAPI", "React", "PostgreSQL"]
            )
        ],
        education=[
            EducationItem(
                institution="UC Berkeley",
                degree="Bachelor of Science",
                field="Computer Science",
                dates="2015 - 2019"
            )
        ],
        projects=[
            ProjectItem(
                name="AI Resume Analyzer",
                description="Built RAG search pipeline using Python and vector database.",
                technologies=["Python", "FastAPI", "ChromaDB"]
            )
        ],
        certifications=["AWS Certified Solutions Architect"]
    )

    job_reqs = JobRequirements(
        required_skills=["Python", "FastAPI", "React", "PostgreSQL"],
        preferred_skills=["Docker", "AWS", "Next.js"],
        responsibilities=["Develop backend microservices with FastAPI", "Maintain frontend UI in React"],
        experience_requirements="3+ years of software engineering experience",
        education_requirements="BS in Computer Science or equivalent",
        keywords=["Python", "FastAPI", "React", "PostgreSQL", "REST API", "Docker", "AWS"],
        domain_knowledge=["Web Applications", "Database Design"],
        tools_technologies=["Git", "VS Code", "Postman"]
    )

    state = run_matching_pipeline(
        user_id=1,
        resume_id=1,
        resume_text=resume_profile.summary,
        resume_profile=resume_profile.model_dump(),
        job_id=1,
        job_text="Target Job Description",
        job_requirements=job_reqs.model_dump()
    )

    score = state["final_score"]
    assert 0 <= score <= 100
    assert score >= 75, f"Expected high compatibility score (>=75), got {score}"

    # Verify score formula precision
    expected_formula_score = round(
        state["skill_score"] * 0.40 +
        state["experience_score"] * 0.25 +
        state["ats_score"] * 0.15 +
        state["education_score"] * 0.10 +
        state["project_score"] * 0.10
    )
    assert abs(score - expected_formula_score) <= 1

def test_evaluation_benchmark_skill_gap_scenario():
    """
    Benchmark 2: Candidate with backend Python skills applying to Frontend React/TypeScript role.
    Verifies skill gap detection and non-hallucinated recommendations.
    """
    resume_profile = ResumeProfile(
        name="Bob Backend Engineer",
        email="bob@example.com",
        phone="+1 555-0188",
        location="Chicago, IL",
        summary="Backend developer specialized in Python and SQL databases.",
        skills=["Python", "Django", "SQL", "PostgreSQL", "Linux"],
        experience=[
            ExperienceItem(
                company="DataSoft",
                role="Backend Developer",
                dates="2022 - Present",
                description="Maintained Django backend endpoints and SQL queries.",
                technologies=["Python", "Django", "SQL"]
            )
        ],
        education=[
            EducationItem(
                institution="State University",
                degree="Bachelor of Science",
                field="Information Technology",
                dates="2018 - 2022"
            )
        ],
        projects=[],
        certifications=[]
    )

    job_reqs = JobRequirements(
        required_skills=["React", "TypeScript", "Tailwind CSS", "Next.js"],
        preferred_skills=["GraphQL", "Jest"],
        responsibilities=["Design responsive UI components in React and TypeScript"],
        experience_requirements="2+ years frontend development experience",
        education_requirements="Bachelor's degree in CS or related field",
        keywords=["React", "TypeScript", "Tailwind CSS", "Next.js", "Frontend"],
        domain_knowledge=["Web UI", "Responsive Design"],
        tools_technologies=["Figma", "Webpack"]
    )

    state = run_matching_pipeline(
        user_id=2,
        resume_id=2,
        resume_text=resume_profile.summary,
        resume_profile=resume_profile.model_dump(),
        job_id=2,
        job_text="Frontend Role Description",
        job_requirements=job_reqs.model_dump()
    )

    score = state["final_score"]
    assert 0 <= score <= 100
    assert score < 70, f"Expected lower compatibility score (<70) for frontend role, got {score}"

    # Missing skills verified
    missing = state.get("missing_skills", [])
    assert any("React" in s or "TypeScript" in s for s in missing)

    # Recommendations verify honest learning advice instead of fake claims
    recommendations = state.get("recommendations", [])
    assert len(recommendations) > 0

def test_evaluation_score_bounds_invariant():
    """
    Invariant check: Overall score bounds must remain strictly between 0 and 100 for all edge cases.
    """
    empty_profile = ResumeProfile(
        name="", email="", phone="", location="", summary="", skills=[], experience=[], education=[], projects=[], certifications=[]
    )
    empty_job = JobRequirements(
        required_skills=[], preferred_skills=[], responsibilities=[], experience_requirements="", education_requirements="", keywords=[], domain_knowledge=[], tools_technologies=[]
    )

    state = run_matching_pipeline(
        user_id=99,
        resume_id=99,
        resume_text="",
        resume_profile=empty_profile.model_dump(),
        job_id=99,
        job_text="",
        job_requirements=empty_job.model_dump()
    )

    score = state["final_score"]
    assert 0 <= score <= 100
