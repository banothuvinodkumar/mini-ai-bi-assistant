from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

db_url = (settings.DATABASE_URL or "").strip().strip('"').strip("'")
if db_url.startswith("DATABASE_URL="):
    db_url = db_url.split("=", 1)[1].strip().strip('"').strip("'")
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

# Robust fallback if psycopg2 isn't installed in the environment yet
if db_url and not db_url.startswith("sqlite"):
    try:
        import psycopg2  # noqa: F401
        engine = create_engine(db_url, pool_pre_ping=True)
    except Exception as e:
        print(f"[DB] PostgreSQL driver/URL init failed ({e}); falling back to local SQLite.")
        sqlite_fallback = "sqlite:///./careermatch.db"
        engine = create_engine(sqlite_fallback, connect_args={"check_same_thread": False})
else:
    engine = create_engine(db_url or "sqlite:///./careermatch.db", connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
