import pytest
from app.rag.rag_service import (
    index_resume_document,
    retrieve_relevant_chunks,
    delete_resume_vector_chunks
)

def test_rag_indexing_and_retrieval():
    resume_id = 101
    user_id = 202
    sample_text = """--- Page 1 ---
John Doe - Senior Software Engineer
Summary: Dedicated engineer with 5 years experience in building AI SaaS monolith applications.

--- Page 2 ---
Skills & Technologies:
Python, FastAPI, Next.js, React, PostgreSQL, LangChain, ChromaDB, Docker, PyMuPDF.

--- Page 3 ---
Work Experience:
Senior Developer at Tech Corp (2022 - Present)
Led backend architecture using FastAPI and SQLAlchemy. Implemented RAG pipeline using LangChain.

Education:
Bachelor of Science in Computer Science, University of Technology (2018 - 2022)
"""

    # Index document
    chunk_count = index_resume_document(
        resume_id=resume_id,
        user_id=user_id,
        raw_text=sample_text,
        page_count=3
    )
    assert chunk_count > 0

    # Retrieve relevant skills section
    skills_results = retrieve_relevant_chunks(
        user_id=user_id,
        resume_id=resume_id,
        query="What programming languages and framework skills does the candidate have?",
        top_k=3
    )
    assert len(skills_results) > 0
    top_result = skills_results[0]
    assert "content" in top_result
    assert "citation" in top_result
    assert "Resume ·" in top_result["citation"]
    assert top_result["metadata"]["resume_id"] == resume_id
    assert top_result["metadata"]["user_id"] == user_id

    # Test user_id / resume_id filtering isolation
    isolated_results = retrieve_relevant_chunks(
        user_id=999,  # Different user
        resume_id=resume_id,
        query="Python skills",
        top_k=3
    )
    assert len(isolated_results) == 0

    # Test vector store cleanup
    delete_resume_vector_chunks(resume_id=resume_id)
    cleared_results = retrieve_relevant_chunks(
        user_id=user_id,
        resume_id=resume_id,
        query="Python skills",
        top_k=3
    )
    assert len(cleared_results) == 0
