# Contrat entre le frontend et l'API

Ce document décrit ce que le frontend envoie et attend de l'API FastAPI.
Si le backend utilise d'autres noms de champs ou d'autres formats, il faut nous mettre d'accord
et modifier l'un ou l'autre.

- Adresse de l'API : variable `NEXT_PUBLIC_API_URL` (par défaut `http://localhost:8000`).
- CORS : l'API doit autoriser l'origine `http://localhost:3000`.
- Toutes les routes sauf `/auth/login` reçoivent l'en-tête `Authorization: Bearer <jeton>`.
  Sans jeton valide, l'API répond **401** et le frontend renvoie à la page de connexion.
- Erreurs : `{"detail": "message clair"}` (400, 401, 404) ou le format 422 de FastAPI.
- Dates au format `AAAA-MM-JJ`.

## Authentification

`POST /auth/login`, corps JSON :

```json
{ "email": "admin@exemple.ht", "mot_de_passe": "..." }
```

Réponse 200 : `{ "access_token": "<jeton JWT>", "token_type": "bearer" }`
Mauvais identifiants : 401 `{"detail": "Courriel ou mot de passe incorrect"}`.

## Tableau de bord

`GET /stats` → `{ "eleves": 12, "classes": 3, "matieres": 6 }`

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

`GET /eleves?classe_id=1&q=jean` (filtres facultatifs ; `q` cherche dans le nom et le prénom),
`POST /eleves` (201), `GET/PUT/DELETE /eleves/{id}`.

## Matières

| Champ | Type |
|---|---|
| `id` | entier (généré) |
| `nom` | texte, unique |
| `coefficient` | entier ≥ 1 |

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
  "eleve": { "id": 1, "matricule": "CH-001", "nom": "Joseph", "prenom": "Marie",
             "date_naissance": "2013-04-12", "sexe": "F", "classe_id": 1 },
  "notes": [
    { "note_id": 1, "matiere_id": 1, "matiere": "Mathématiques", "coefficient": 3,
      "valeur": 85, "date": "2026-11-20" }
  ],
  "moyenne": 79.0
}
```

`moyenne` = somme(valeur × coefficient) / somme(coefficients), ou `null` si l'élève n'a aucune note.
