from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import Base, engine, ensure_database_exists
from app.routers import admin, ai_integration, auth, parent, public
from app.routers import settings as settings_router
from seed import run_seed


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Automatically ensure MySQL database, tables, initial admin, and reference rows exist
    ensure_database_exists()
    Base.metadata.create_all(bind=engine)
    run_seed()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="NutriGuard AI FastAPI + MySQL Backend (AI module left pluggable for later configuration).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded child reference photos
settings.upload_root.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.upload_root)), name="uploads")

app.include_router(public.router)
app.include_router(auth.router)
app.include_router(settings_router.router)
app.include_router(parent.router)
app.include_router(admin.router)
app.include_router(ai_integration.router)


@app.get("/")
def root():
    return {
        "service": settings.APP_NAME,
        "status": "running",
        "docs": "/docs",
    }
