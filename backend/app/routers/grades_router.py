from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from app.auth import get_current_user
from app.database import get_db
from app.models import Eleve, Matiere, Note
from app.schemas import (
    NoteCreate,
    NoteResponse,
    NoteUpdate,
    ReleveItem,
    ReleveResponse,
)

router = APIRouter(tags=["Notes et Relevés"], dependencies=[Depends(get_current_user)])


def _serialize_note(note: Note) -> NoteResponse:
    return NoteResponse(
        id=note.id,
        eleve_id=note.eleve_id,
        matiere_id=note.matiere_id,
        valeur=note.valeur,
        date=note.date,
        matiere_nom=note.matiere.nom if note.matiere else None,
        coefficient=note.matiere.coefficient if note.matiere else None,
    )


@router.get("/notes", response_model=list[NoteResponse])
def list_notes(eleve_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Note).options(joinedload(Note.matiere))
    if eleve_id is not None:
        query = query.filter(Note.eleve_id == eleve_id)
    notes = query.order_by(Note.id.asc()).all()
    return [_serialize_note(n) for n in notes]


@router.post("/notes", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(payload: NoteCreate, db: Session = Depends(get_db)):
    eleve = db.query(Eleve).filter(Eleve.id == payload.eleve_id).first()
    if not eleve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Élève introuvable")

    matiere = db.query(Matiere).filter(Matiere.id == payload.matiere_id).first()
    if not matiere:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Matière introuvable")

    note = Note(
        eleve_id=payload.eleve_id,
        matiere_id=payload.matiere_id,
        valeur=payload.valeur,
        date=payload.date or datetime.now(timezone.utc).date(),
    )
    db.add(note)
    try:
        db.commit()
        db.refresh(note)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Erreur d'intégrité lors de l'enregistrement de la note",
        )
    note.matiere = matiere
    return _serialize_note(note)


@router.put("/notes/{note_id}", response_model=NoteResponse)
def update_note(note_id: int, payload: NoteUpdate, db: Session = Depends(get_db)):
    note = db.query(Note).options(joinedload(Note.matiere)).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note introuvable")

    if payload.eleve_id is not None:
        if not db.query(Eleve).filter(Eleve.id == payload.eleve_id).first():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Élève introuvable")
        note.eleve_id = payload.eleve_id

    if payload.matiere_id is not None:
        matiere = db.query(Matiere).filter(Matiere.id == payload.matiere_id).first()
        if not matiere:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Matière introuvable")
        note.matiere_id = payload.matiere_id
        note.matiere = matiere

    if payload.valeur is not None:
        note.valeur = payload.valeur

    if payload.date is not None:
        note.date = payload.date

    try:
        db.commit()
        db.refresh(note)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Erreur d'intégrité lors de la mise à jour de la note",
        )
    return _serialize_note(note)


@router.delete("/notes/{note_id}", status_code=status.HTTP_200_OK)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note introuvable")
    db.delete(note)
    db.commit()
    return {"message": "Note supprimée"}


@router.get("/eleves/{eleve_id}/releve", response_model=ReleveResponse)
def get_releve(eleve_id: int, db: Session = Depends(get_db)):
    eleve = (
        db.query(Eleve)
        .options(joinedload(Eleve.classe), joinedload(Eleve.notes).joinedload(Note.matiere))
        .filter(Eleve.id == eleve_id)
        .first()
    )
    if not eleve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Élève introuvable")

    items: list[ReleveItem] = []
    somme_ponderee = 0.0
    somme_coefficients = 0.0

    for n in eleve.notes:
        if not n.matiere:
            continue
        coef = float(n.matiere.coefficient)
        val = float(n.valeur)
        somme_ponderee += val * coef
        somme_coefficients += coef
        items.append(
            ReleveItem(
                note_id=n.id,
                matiere_id=n.matiere.id,
                matiere_nom=n.matiere.nom,
                coefficient=coef,
                valeur=val,
                date=n.date,
            )
        )

    moyenne = (
        round(somme_ponderee / somme_coefficients, 2)
        if somme_coefficients > 0
        else None
    )

    return ReleveResponse(
        eleve_id=eleve.id,
        matricule=eleve.matricule,
        nom=eleve.nom,
        prenom=eleve.prenom,
        classe_nom=eleve.classe.nom if eleve.classe else "",
        notes=items,
        somme_coefficients=somme_coefficients,
        moyenne_ponderee=moyenne,
    )