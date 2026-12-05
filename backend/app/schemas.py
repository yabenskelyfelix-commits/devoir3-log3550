from datetime import date as DataType
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class StatsResponse(BaseModel):
    total_eleves: int
    total_classes: int
    total_matieres: int


class ClasseBase(BaseModel):
    nom: str = Field(..., min_length=1, max_length=120)
    annee_scolaire: str = Field(..., min_length=1, max_length=40)


class ClasseCreate(ClasseBase):
    pass


class ClasseUpdate(ClasseBase):
    pass


class ClasseResponse(ClasseBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


class EleveBase(BaseModel):
    matricule: str = Field(..., min_length=1, max_length=60)
    nom: str = Field(..., min_length=1, max_length=120)
    prenom: str = Field(..., min_length=1, max_length=120)
    date_naissance: DataType
    sexe: str = Field(..., min_length=1, max_length=20)
    classe_id: int


class EleveCreate(EleveBase):
    pass


class EleveUpdate(EleveBase):
    pass


class EleveResponse(EleveBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    classe_nom: str | None = None


class ElevePaginatedResponse(BaseModel):
    items: list[EleveResponse]
    total: int
    skip: int
    limit: int


class MatiereBase(BaseModel):
    nom: str = Field(..., min_length=1, max_length=120)
    coefficient: float = Field(..., gt=0)


class MatiereCreate(MatiereBase):
    pass


class MatiereUpdate(MatiereBase):
    pass


class MatiereResponse(MatiereBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


class NoteBase(BaseModel):
    eleve_id: int
    matiere_id: int
    valeur: float = Field(..., ge=0, le=100)
    date: DataType | None = None


class NoteCreate(NoteBase):
    pass


class NoteUpdate(BaseModel):
    eleve_id: int | None = None
    matiere_id: int | None = None
    valeur: float | None = Field(default=None, ge=0, le=100)
    date: DataType | None = None


class NoteResponse(NoteBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    matiere_nom: str | None = None
    coefficient: float | None = None


class ReleveItem(BaseModel):
    note_id: int
    matiere_id: int
    matiere_nom: str
    coefficient: float
    valeur: float
    date: DataType


class ReleveResponse(BaseModel):
    eleve_id: int
    matricule: str
    nom: str
    prenom: str
    classe_nom: str
    notes: list[ReleveItem]
    somme_coefficients: float
    moyenne_ponderee: float | None