from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine, ensure_database_exists
from app.routers import admin, auth, parent, public
from app.routers import settings as settings_router
from app.services.ai_service import ai_service
from seed import run_seed


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_database_exists()
    Base.metadata.create_all(bind=engine)
    ai_service.ensure_loaded()
    run_seed()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0",
    description="NutriGuard AI Group & District Malnutrition Prediction FastAPI + MySQL Backend.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(public.router)
app.include_router(auth.router)
app.include_router(settings_router.router)
app.include_router(parent.router)
app.include_router(admin.router)


@app.get("/")
def root():
    return {
        "service": settings.APP_NAME,
        "mode": "group_district_prediction",
        "aiConfigured": ai_service.is_configured,
        "docs": "/docs",
    }
