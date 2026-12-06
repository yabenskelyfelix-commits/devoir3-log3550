import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import Utilisateur
from app.routers import auth_router, grades_router, school_router

load_dotenv()


def seed_admin() -> None:
    admin_email = os.getenv("ADMIN_EMAIL", "admin@collegehorizon.edu")
    admin_password = os.getenv("ADMIN_PASSWORD", "Admin123!")
    db = SessionLocal()
    try:
        existing = db.query(Utilisateur).filter(Utilisateur.email == admin_email).first()
        if not existing:
            admin = Utilisateur(
                email=admin_email,
                mot_de_passe_hache=hash_password(admin_password),
            )
            db.add(admin)
            db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_admin()
    yield


app = FastAPI(
    title="API Gestion Scolaire - Collège Horizon",
    version="1.0.0",
    lifespan=lifespan,
)

# Une seule chaîne : les origines autorisées sont séparées par des virgules
raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,https://frontend-gestion-scolaire-production.up.railway.app",
)
origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(school_router.router)
app.include_router(grades_router.router)


@app.get("/health")
def health():
    return {"status": "ok"}
