from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

db_url = settings.DATABASE_URL

# Robust fallback if psycopg2 isn't installed in the environment yet
if not db_url.startswith("sqlite"):
    try:
        import psycopg2  # noqa: F401
        engine = create_engine(db_url, pool_pre_ping=True)
    except (ImportError, Exception):
        # Fallback to local SQLite DB for dev/testing when PostgreSQL driver is uninstalled or unreachable
        sqlite_fallback = "sqlite:///./careermatch.db"
        engine = create_engine(sqlite_fallback, connect_args={"check_same_thread": False})
else:
    engine = create_engine(db_url, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
