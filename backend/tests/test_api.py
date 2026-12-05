from datetime import date
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.auth import hash_password
from app.database import Base, get_db
from app.main import app
from app.models import Utilisateur

SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    db.add(
        Utilisateur(
            email="admin@collegehorizon.edu",
            mot_de_passe_hache=hash_password("Admin123!"),
        )
    )
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


def get_auth_headers() -> dict[str, str]:
    res = client.post(
        "/auth/login",
        json={"email": "admin@collegehorizon.edu", "password": "Admin123!"},
    )
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_protected_routes_require_jwt():
    res = client.get("/stats")
    assert res.status_code == 401


def test_login_invalid_credentials():
    res = client.post(
        "/auth/login",
        json={"email": "admin@collegehorizon.edu", "password": "MauvaisPassword"},
    )
    assert res.status_code == 401


def test_full_school_workflow_and_weighted_average():
    headers = get_auth_headers()

    # 1. Créer une classe + vérifier unicité
    c_res = client.post(
        "/classes",
        json={"nom": "7e année A", "annee_scolaire": "2026-2027"},
        headers=headers,
    )
    assert c_res.status_code == 201
    classe_id = c_res.json()["id"]

    dup_classe = client.post(
        "/classes",
        json={"nom": "7e année A", "annee_scolaire": "2026-2027"},
        headers=headers,
    )
    assert dup_classe.status_code == 400

    # 2. Créer un élève
    e_res = client.post(
        "/eleves",
        json={
            "matricule": "ELV-001",
            "nom": "Felix",
            "prenom": "Yabens",
            "date_naissance": str(date(2012, 5, 14)),
            "sexe": "M",
            "classe_id": classe_id,
        },
        headers=headers,
    )
    assert e_res.status_code == 201
    eleve_id = e_res.json()["id"]

    # 3. Créer deux matières
    m1 = client.post(
        "/matieres",
        json={"nom": "Mathématiques", "coefficient": 3},
        headers=headers,
    )
    m2 = client.post(
        "/matieres",
        json={"nom": "Français", "coefficient": 2},
        headers=headers,
    )
    assert m1.status_code == 201
    assert m2.status_code == 201

    # 4. Note hors borne (> 100) rejetée en 422
    bad_note = client.post(
        "/notes",
        json={"eleve_id": eleve_id, "matiere_id": m1.json()["id"], "valeur": 105},
        headers=headers,
    )
    assert bad_note.status_code == 422

    # 5. Enregistrer deux notes valides : (80*3 + 90*2) / 5 = 84.0
    n1 = client.post(
        "/notes",
        json={"eleve_id": eleve_id, "matiere_id": m1.json()["id"], "valeur": 80},
        headers=headers,
    )
    n2 = client.post(
        "/notes",
        json={"eleve_id": eleve_id, "matiere_id": m2.json()["id"], "valeur": 90},
        headers=headers,
    )
    assert n1.status_code == 201
    assert n2.status_code == 201

    # 6. Vérifier le relevé et la moyenne pondérée
    rel = client.get(f"/eleves/{eleve_id}/releve", headers=headers)
    assert rel.status_code == 200
    assert rel.json()["moyenne_ponderee"] == 84.0

    # 7. Vérifier /stats
    stats = client.get("/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json() == {
        "total_eleves": 1,
        "total_classes": 1,
        "total_matieres": 2,
    }