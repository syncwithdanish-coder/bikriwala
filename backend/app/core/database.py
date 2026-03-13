from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Production-grade connection pool settings
engine = create_engine(
    settings.DATABASE_URL,
    pool_size=10,           # maintain up to 10 connections
    max_overflow=20,        # allow 20 extra under load
    pool_pre_ping=True,     # verify connection before checkout
    pool_recycle=1800,      # recycle connections after 30 min
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
