from typing import List, Dict, Any
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.rag.vector_store import vector_store

def index_resume_document(resume_id: int, user_id: int, raw_text: str, page_count: int = 1) -> int:
    """
    Chunks raw text page by page using LangChain RecursiveCharacterTextSplitter,
    infers section metadata, generates IDs, and indexes into ChromaDB vector store.
    """
    if not raw_text or not raw_text.strip():
        return 0

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=600,
        chunk_overlap=100,
        separators=["\n\n", "\n", ". ", " ", ""]
    )

    # Split pages if page markers present
    page_blocks = raw_text.split("--- Page ")
    documents: List[str] = []
    metadatas: List[Dict[str, Any]] = []
    chunk_ids: List[str] = []

    chunk_counter = 0

    for block in page_blocks:
        if not block.strip():
            continue

        # Parse page number
        page_num = 1
        block_text = block
        if " ---" in block:
            parts = block.split(" ---", 1)
            try:
                page_num = int(parts[0].strip())
                block_text = parts[1]
            except ValueError:
                page_num = 1

        chunks = splitter.split_text(block_text)

        for chunk in chunks:
            if not chunk.strip():
                continue

            chunk_counter += 1
            section_name = _infer_section_name(chunk)

            doc_id = f"resume_{resume_id}_p{page_num}_c{chunk_counter}"
            documents.append(chunk.strip())
            metadatas.append({
                "resume_id": resume_id,
                "user_id": user_id,
                "page": page_num,
                "section": section_name
            })
            chunk_ids.append(doc_id)

    if documents:
        vector_store.add_documents(documents=documents, metadatas=metadatas, ids=chunk_ids)

    return len(documents)


def retrieve_relevant_chunks(
    user_id: int, 
    resume_id: int, 
    query: str, 
    top_k: int = 5
) -> List[Dict[str, Any]]:
    """
    Retrieves similarity-matched chunks from ChromaDB for a given resume & user.
    """
    filter_dict = {
        "resume_id": resume_id,
        "user_id": user_id
    }

    results = vector_store.similarity_search(query=query, filter_dict=filter_dict, top_k=top_k)

    # Format citations
    for r in results:
        meta = r.get("metadata", {})
        section = meta.get("section", "General")
        page = meta.get("page", 1)
        r["citation"] = f"Resume · {section} · Page {page}"

    return results


def delete_resume_vector_chunks(resume_id: int) -> None:
    """
    Deletes all vector chunks associated with a specific resume_id.
    """
    vector_store.delete_documents(filter_dict={"resume_id": resume_id})


def _infer_section_name(text: str) -> str:
    """Heuristic helper to infer section title from chunk content."""
    lower = text.lower()
    if any(k in lower for k in ["skill", "technologies", "languages", "frameworks", "tools"]):
        return "Skills"
    if any(k in lower for k in ["experience", "employment", "work history", "engineer", "developer", "manager"]):
        return "Experience"
    if any(k in lower for k in ["education", "university", "college", "degree", "bachelor", "master", "gpa"]):
        return "Education"
    if any(k in lower for k in ["project", "portfolio", "built", "implemented"]):
        return "Projects"
    if any(k in lower for k in ["summary", "objective", "profile", "about"]):
        return "Summary"
    if any(k in lower for k in ["certification", "certified", "license"]):
        return "Certifications"
    return "Overview"
