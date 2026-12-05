# Contrat entre le frontend et l'API

Ce document décrit ce que le frontend envoie et attend de l'API FastAPI du dossier `backend/`.
Il a été mis à jour pour correspondre aux formats réels du backend.

- Adresse de l'API : variable `NEXT_PUBLIC_API_URL` (par défaut `http://localhost:8000`).
- CORS : l'API doit autoriser l'origine `http://localhost:3000`.
- Toutes les routes sauf `/auth/login` reçoivent l'en-tête `Authorization: Bearer <jeton>`.
  Sans jeton valide, l'API répond **401** et le frontend renvoie à la page de connexion.
- Erreurs : `{"detail": "message clair"}` (400, 401, 404) ou le format 422 de FastAPI.
- Suppressions (`DELETE`) : réponse 200 avec `{"message": "..."}`.
- Dates au format `AAAA-MM-JJ`.

## Authentification

`POST /auth/login`, corps JSON :

```json
{ "email": "admin@exemple.ht", "password": "..." }
```

Réponse 200 : `{ "access_token": "<jeton JWT>", "token_type": "bearer" }`
Mauvais identifiants : 401 `{"detail": "Courriel ou mot de passe incorrect"}`.

## Tableau de bord

`GET /stats` → `{ "total_eleves": 12, "total_classes": 3, "total_matieres": 6 }`

## Classes

| Champ | Type |
|---|---|
| `id` | entier (généré) |
| `nom` | texte, unique (ex. « 7e année A ») |
| `annee_scolaire` | texte (ex. « 2026-2027 ») |

`GET /classes` (liste), `POST /classes` (201), `GET/PUT/DELETE /classes/{id}` (DELETE : 204).

## Élèves

| Champ | Type |
|---|---|
| `id` | entier (généré) |
| `matricule` | texte, unique |
| `nom`, `prenom` | texte |
| `date_naissance` | date `AAAA-MM-JJ` |
| `sexe` | `"M"` ou `"F"` |
| `classe_id` | entier (id d'une classe) |
| `classe_nom` | texte (dans les réponses seulement) |

`GET /eleves?classe_id=1&q=jean&skip=0&limit=10` : filtres facultatifs (`q` cherche dans le nom,
le prénom et le matricule) et pagination (`limit` : 20 par défaut, 100 au maximum). Réponse :

```json
{ "items": [ { "id": 1, "matricule": "CH-001", "...": "..." } ], "total": 35, "skip": 0, "limit": 10 }
```

`POST /eleves` (201), `GET/PUT/DELETE /eleves/{id}`.

## Matières

| Champ | Type |
|---|---|
| `id` | entier (généré) |
| `nom` | texte, unique |
| `coefficient` | nombre > 0 (le frontend demande un entier de 1 à 10) |

`GET /matieres`, `POST /matieres` (201), `GET/PUT/DELETE /matieres/{id}`.

## Notes

| Champ | Type |
|---|---|
| `id` | entier (généré) |
| `eleve_id` | entier |
| `matiere_id` | entier |
| `valeur` | nombre entre 0 et 100 |
| `date` | date `AAAA-MM-JJ` |

`GET /notes?eleve_id=1` (filtre facultatif), `POST /notes` (201), `PUT/DELETE /notes/{id}`.

## Relevé de notes

`GET /eleves/{id}/releve` :

```json
{
  "eleve_id": 1, "matricule": "CH-001", "nom": "Joseph", "prenom": "Marie", "classe_nom": "7e année A",
  "notes": [
    { "note_id": 1, "matiere_id": 1, "matiere_nom": "Mathématiques", "coefficient": 3,
      "valeur": 85, "date": "2026-12-05" }
  ],
  "somme_coefficients": 5,
  "moyenne_ponderee": 79.0
}
```

`moyenne_ponderee` = somme(valeur × coefficient) / somme(coefficients), ou `null` si l'élève n'a aucune note.
La date de naissance et le sexe sont lus avec `GET /eleves/{id}`.
