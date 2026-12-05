from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from app.auth import get_current_user
from app.database import get_db
from app.models import Classe, Eleve, Matiere, Utilisateur
from app.schemas import (
    ClasseCreate,
    ClasseResponse,
    ClasseUpdate,
    EleveCreate,
    ElevePaginatedResponse,
    EleveResponse,
    EleveUpdate,
    MatiereCreate,
    MatiereResponse,
    MatiereUpdate,
    StatsResponse,
)

router = APIRouter(tags=["Scolarité"], dependencies=[Depends(get_current_user)])


@router.get("/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    return StatsResponse(
        total_eleves=db.query(Eleve).count(),
        total_classes=db.query(Classe).count(),
        total_matieres=db.query(Matiere).count(),
    )


# --- CLASSES ---

@router.get("/classes", response_model=list[ClasseResponse])
def list_classes(db: Session = Depends(get_db)):
    return db.query(Classe).order_by(Classe.id.asc()).all()


@router.post("/classes", response_model=ClasseResponse, status_code=status.HTTP_201_CREATED)
def create_classe(payload: ClasseCreate, db: Session = Depends(get_db)):
    classe = Classe(nom=payload.nom.strip(), annee_scolaire=payload.annee_scolaire.strip())
    db.add(classe)
    try:
        db.commit()
        db.refresh(classe)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Une classe avec ce nom existe déjà",
        )
    return classe


@router.get("/classes/{classe_id}", response_model=ClasseResponse)
def get_classe(classe_id: int, db: Session = Depends(get_db)):
    classe = db.query(Classe).filter(Classe.id == classe_id).first()
    if not classe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classe introuvable")
    return classe


@router.put("/classes/{classe_id}", response_model=ClasseResponse)
def update_classe(classe_id: int, payload: ClasseUpdate, db: Session = Depends(get_db)):
    classe = db.query(Classe).filter(Classe.id == classe_id).first()
    if not classe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classe introuvable")

    classe.nom = payload.nom.strip()
    classe.annee_scolaire = payload.annee_scolaire.strip()
    try:
        db.commit()
        db.refresh(classe)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Une classe avec ce nom existe déjà",
        )
    return classe


@router.delete("/classes/{classe_id}", status_code=status.HTTP_200_OK)
def delete_classe(classe_id: int, db: Session = Depends(get_db)):
    classe = db.query(Classe).filter(Classe.id == classe_id).first()
    if not classe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classe introuvable")
    db.delete(classe)
    db.commit()
    return {"message": "Classe supprimée"}


# --- ELEVES ---

def _serialize_eleve(eleve: Eleve) -> EleveResponse:
    return EleveResponse(
        id=eleve.id,
        matricule=eleve.matricule,
        nom=eleve.nom,
        prenom=eleve.prenom,
        date_naissance=eleve.date_naissance,
        sexe=eleve.sexe,
        classe_id=eleve.classe_id,
        classe_nom=eleve.classe.nom if eleve.classe else None,
    )


@router.get("/eleves", response_model=ElevePaginatedResponse)
def list_eleves(
    classe_id: int | None = None,
    q: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Eleve).options(joinedload(Eleve.classe))
    if classe_id is not None:
        query = query.filter(Eleve.classe_id == classe_id)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Eleve.nom.ilike(pattern),
                Eleve.prenom.ilike(pattern),
                Eleve.matricule.ilike(pattern),
            )
        )

    total = query.count()
    eleves = query.order_by(Eleve.id.asc()).offset(skip).limit(limit).all()
    return ElevePaginatedResponse(
        items=[_serialize_eleve(e) for e in eleves],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.post("/eleves", response_model=EleveResponse, status_code=status.HTTP_201_CREATED)
def create_eleve(payload: EleveCreate, db: Session = Depends(get_db)):
    classe = db.query(Classe).filter(Classe.id == payload.classe_id).first()
    if not classe:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La classe spécifiée n'existe pas",
        )

    eleve = Eleve(
        matricule=payload.matricule.strip(),
        nom=payload.nom.strip(),
        prenom=payload.prenom.strip(),
        date_naissance=payload.date_naissance,
        sexe=payload.sexe.strip(),
        classe_id=payload.classe_id,
    )
    db.add(eleve)
    try:
        db.commit()
        db.refresh(eleve)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce matricule est déjà attribué à un élève",
        )
    eleve.classe = classe
    return _serialize_eleve(eleve)


@router.get("/eleves/{eleve_id}", response_model=EleveResponse)
def get_eleve(eleve_id: int, db: Session = Depends(get_db)):
    eleve = (
        db.query(Eleve)
        .options(joinedload(Eleve.classe))
        .filter(Eleve.id == eleve_id)
        .first()
    )
    if not eleve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Élève introuvable")
    return _serialize_eleve(eleve)


@router.put("/eleves/{eleve_id}", response_model=EleveResponse)
def update_eleve(eleve_id: int, payload: EleveUpdate, db: Session = Depends(get_db)):
    eleve = db.query(Eleve).filter(Eleve.id == eleve_id).first()
    if not eleve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Élève introuvable")

    classe = db.query(Classe).filter(Classe.id == payload.classe_id).first()
    if not classe:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La classe spécifiée n'existe pas",
        )

    eleve.matricule = payload.matricule.strip()
    eleve.nom = payload.nom.strip()
    eleve.prenom = payload.prenom.strip()
    eleve.date_naissance = payload.date_naissance
    eleve.sexe = payload.sexe.strip()
    eleve.classe_id = payload.classe_id

    try:
        db.commit()
        db.refresh(eleve)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce matricule est déjà attribué à un élève",
        )
    eleve.classe = classe
    return _serialize_eleve(eleve)


@router.delete("/eleves/{eleve_id}", status_code=status.HTTP_200_OK)
def delete_eleve(eleve_id: int, db: Session = Depends(get_db)):
    eleve = db.query(Eleve).filter(Eleve.id == eleve_id).first()
    if not eleve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Élève introuvable")
    db.delete(eleve)
    db.commit()
    return {"message": "Élève supprimé"}


# --- MATIERES ---

@router.get("/matieres", response_model=list[MatiereResponse])
def list_matieres(db: Session = Depends(get_db)):
    return db.query(Matiere).order_by(Matiere.id.asc()).all()


@router.post("/matieres", response_model=MatiereResponse, status_code=status.HTTP_201_CREATED)
def create_matiere(payload: MatiereCreate, db: Session = Depends(get_db)):
    matiere = Matiere(nom=payload.nom.strip(), coefficient=payload.coefficient)
    db.add(matiere)
    try:
        db.commit()
        db.refresh(matiere)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Une matière avec ce nom existe déjà",
        )
    return matiere


@router.get("/matieres/{matiere_id}", response_model=MatiereResponse)
def get_matiere(matiere_id: int, db: Session = Depends(get_db)):
    matiere = db.query(Matiere).filter(Matiere.id == matiere_id).first()
    if not matiere:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Matière introuvable")
    return matiere


@router.put("/matieres/{matiere_id}", response_model=MatiereResponse)
def update_matiere(matiere_id: int, payload: MatiereUpdate, db: Session = Depends(get_db)):
    matiere = db.query(Matiere).filter(Matiere.id == matiere_id).first()
    if not matiere:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Matière introuvable")

    matiere.nom = payload.nom.strip()
    matiere.coefficient = payload.coefficient
    try:
        db.commit()
        db.refresh(matiere)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Une matière avec ce nom existe déjà",
        )
    return matiere


@router.delete("/matieres/{matiere_id}", status_code=status.HTTP_200_OK)
def delete_matiere(matiere_id: int, db: Session = Depends(get_db)):
    matiere = db.query(Matiere).filter(Matiere.id == matiere_id).first()
    if not matiere:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Matière introuvable")
    db.delete(matiere)
    db.commit()
    return {"message": "Matière supprimée"}