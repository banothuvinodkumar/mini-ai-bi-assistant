import fitz  # PyMuPDF
from fastapi import HTTPException, status
from typing import List, Dict, Any, Tuple

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

def validate_pdf_file(filename: str, file_contents: bytes) -> None:
    """
    Validates PDF file extension, size limit, and PDF magic header bytes.
    """
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files (.pdf) are allowed."
        )

    if len(file_contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds the 10 MB limit ({len(file_contents) / (1024 * 1024):.2f} MB)."
        )

    # Check PDF magic bytes header: %PDF-
    if not file_contents.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file format or corrupted PDF header."
        )

def extract_text_from_pdf(file_contents: bytes) -> Tuple[str, List[Dict[str, Any]], bool]:
    """
    Extracts text page-by-page using PyMuPDF.
    Returns:
      - raw_text: full concatenated text
      - pages: list of {"page": int, "text": str}
      - is_scanned_warning: boolean indicating scanned/image-only PDF
    """
    try:
        doc = fitz.open(stream=file_contents, filetype="pdf")
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to parse PDF contents: {str(e)}"
        )

    pages = []
    full_text_list = []

    for page_num in range(len(doc)):
        page = doc.load_page(page_num)
        text = page.get_text("text") or ""
        clean_page_text = text.strip()
        pages.append({
            "page": page_num + 1,
            "text": clean_page_text
        })
        if clean_page_text:
            full_text_list.append(f"--- Page {page_num + 1} ---\n{clean_page_text}")

    full_text = "\n\n".join(full_text_list)
    is_scanned = len(full_text.strip()) < 50

    return full_text, pages, is_scanned
