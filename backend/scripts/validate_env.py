import sys
import os

# Add backend root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.config import settings
from app.core.database import engine
from app.rag.vector_store import vector_store

def validate_environment():
    """
    Validates backend environment configurations, database connectivity,
    vector store status, and LLM API setup.
    """
    print("=" * 60)
    print(f"  CareerMatch AI Environment Validation Check")
    print(f"  Version: {settings.VERSION} | App: {settings.PROJECT_NAME}")
    print("=" * 60)

    checks_passed = 0
    total_checks = 4

    # 1. Database Connection Check
    try:
        with engine.connect() as conn:
            print("[PASS] Database Connection: Successfully connected to PostgreSQL/SQLite database.")
            checks_passed += 1
    except Exception as e:
        print(f"[FAIL] Database Connection: Failed to connect to database: {e}")

    # 2. Secret Key Configuration Check
    if settings.JWT_SECRET and len(settings.JWT_SECRET) >= 16:
        print("[PASS] JWT Secret Key: Secret key is configured and sufficiently secure.")
        checks_passed += 1
    else:
        print("[WARN] JWT Secret Key: Using default or weak secret key. Set JWT_SECRET in .env for production.")

    # 3. Google Gemini API Key Check
    if settings.GEMINI_API_KEY:
        print("[PASS] Google Gemini API: GEMINI_API_KEY is configured.")
        checks_passed += 1
    else:
        print("[INFO] Google Gemini API: GEMINI_API_KEY is not set. Intelligent rule-assisted fallback mode active.")
        checks_passed += 1

    # 4. Vector Store Connection Check
    try:
        doc_count = vector_store.get_document_count()
        print(f"[PASS] Vector Store ({vector_store.__class__.__name__}): Store active. Indexed document chunks: {doc_count}")
        checks_passed += 1
    except Exception as e:
        print(f"[FAIL] Vector Store Check: Vector store inspection failed: {e}")

    print("-" * 60)
    print(f"Validation Result: {checks_passed}/{total_checks} checks passed successfully.")
    print("=" * 60)

if __name__ == "__main__":
    validate_environment()
