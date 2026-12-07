from urllib.parse import quote_plus
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.config import settings


def ensure_database_exists() -> None:
    """
    Automatically creates the target MySQL database on first run if it does not exist.
    """
    user = quote_plus(settings.DB_USER)
    password = quote_plus(settings.DB_PASSWORD)
    server_url = (
        f"mysql+pymysql://{user}:{password}@{settings.DB_HOST}:{settings.DB_PORT}/"
        "?charset=utf8mb4"
    )
    temp_engine = create_engine(server_url, pool_pre_ping=True)
    db_name = settings.DB_NAME.replace("`", "")
    try:
        with temp_engine.connect() as conn:
            conn.execute(
                text(
                    f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                    "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                )
            )
            conn.commit()
    finally:
        temp_engine.dispose()


engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_recycle=1800,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
