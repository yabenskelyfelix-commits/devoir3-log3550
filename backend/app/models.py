from datetime import date, datetime, timezone
from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import relationship
from app.database import Base


class Utilisateur(Base):
    __tablename__ = "utilisateurs"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    mot_de_passe_hache = Column(String(255), nullable=False)


class Classe(Base):
    __tablename__ = "classes"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(120), unique=True, nullable=False, index=True)
    annee_scolaire = Column(String(40), nullable=False)

    eleves = relationship(
        "Eleve",
        back_populates="classe",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Eleve(Base):
    __tablename__ = "eleves"

    id = Column(Integer, primary_key=True, index=True)
    matricule = Column(String(60), unique=True, nullable=False, index=True)
    nom = Column(String(120), nullable=False)
    prenom = Column(String(120), nullable=False)
    date_naissance = Column(Date, nullable=False)
    sexe = Column(String(20), nullable=False)
    classe_id = Column(
        Integer,
        ForeignKey("classes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    classe = relationship("Classe", back_populates="eleves")
    notes = relationship(
        "Note",
        back_populates="eleve",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Matiere(Base):
    __tablename__ = "matieres"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(120), unique=True, nullable=False, index=True)
    coefficient = Column(Float, nullable=False)

    notes = relationship(
        "Note",
        back_populates="matiere",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Note(Base):
    __tablename__ = "notes"
    __table_args__ = (
        CheckConstraint("valeur >= 0 AND valeur <= 100", name="ck_note_valeur_0_100"),
    )

    id = Column(Integer, primary_key=True, index=True)
    eleve_id = Column(
        Integer,
        ForeignKey("eleves.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    matiere_id = Column(
        Integer,
        ForeignKey("matieres.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    valeur = Column(Float, nullable=False)
    date = Column(Date, default=lambda: datetime.now(timezone.utc).date(), nullable=False)

    eleve = relationship("Eleve", back_populates="notes")
    matiere = relationship("Matiere", back_populates="notes")