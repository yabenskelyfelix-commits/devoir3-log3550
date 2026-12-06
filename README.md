# Collège Horizon — Système de gestion scolaire (LOG3550)

Application web full-stack de gestion scolaire développée dans le cadre du cours **LOG3550**, composée d'une API REST **FastAPI** (avec **SQLAlchemy 2.0**, authentification **JWT**, et support **SQLite** en développement local ou **PostgreSQL**) et d'un frontend **Next.js** (**App Router** + **Tailwind CSS**).

---

## Table des matières

1. [Description et fonctionnalités principales](#1-description-et-fonctionnalités-principales)
2. [Membres de l'équipe](#2-membres-de-léquipe)
3. [Architecture technique](#3-architecture-technique)
4. [Prérequis système](#4-prérequis-système)
5. [Installation et démarrage du backend (FastAPI)](#5-installation-et-démarrage-du-backend-fastapi)
6. [Installation et démarrage du frontend (Next.js)](#6-installation-et-démarrage-du-frontend-nextjs)
7. [Identifiants de l'administrateur de test](#7-identifiants-de-ladministrateur-de-test)
8. [Exécution des tests](#8-exécution-des-tests)
9. [Points d'attention et conventions](#9-points-dattention-et-conventions)
10. [Structure générale du dépôt](#10-structure-générale-du-dépôt)
11. [Workflow Git](#11-workflow-git)

---

## 1. Description et fonctionnalités principales

Ce projet permet de gérer les opérations académiques du **Collège Horizon** via une interface web reliée à une API REST :

- **Authentification administrateur (JWT) :** connexion via `/auth/login`, stockage du jeton côté client et protection des routes d'administration (`/tableau-de-bord`, `/eleves`, `/notes`, etc.).
- **Gestion des élèves (`/eleves` et `/eleves/[id]`) :** création, modification, suppression, recherche textuelle (`q`), filtrage par classe (`classe_id`) et consultation détaillée.
- **Gestion des classes et matières :** chargement des classes pour le filtrage et l'affectation, et des matières (avec coefficients) pour la saisie des notes.
- **Gestion des notes (`/notes`) :** création, modification, suppression, filtrage par élève (`eleve_id`) et validation des notes (de `0` à `100`).

---

## 2. Membres de l'équipe

- **Yabens-Kely Felix**
- **Jackensly Charles**
- **Aleus Morleus Dinia Bethsaïda**

---

## 3. Architecture technique

| Couche | Technologies | Rôle |
| :--- | :--- | :--- |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic | Endpoints REST, validation des données, authentification JWT, accès base de données |
| **Base de données** | SQLite (`sqlite:///./dev.db`) par défaut en local ; PostgreSQL possible | Persistance des utilisateurs, classes, matières, élèves et notes |
| **Frontend** | Next.js (App Router), React, Tailwind CSS | Interface utilisateur, formulaires, tableaux, appels API centralisés (`lib/api.js`) |

---

## 4. Prérequis système

- **Python** (`3.10+` recommandé) et `pip`
- **Node.js** (`18+` / `20+` recommandé) et `npm`
- **Git**

---

## 5. Installation et démarrage du backend (FastAPI)

Placez-vous dans le dossier `backend/` :

```bash
cd backend
```

### 5.1 Créer et activer l'environnement virtuel

**Sous Linux / WSL / macOS :**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Sous Windows (PowerShell) :**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 5.2 Installer les dépendances Python

```bash
pip install -r requirements.txt
```

### 5.3 Configurer les variables d'environnement (`backend/.env`)

Créez un fichier `.env` dans le dossier `backend/` avec SQLite :

```env
DATABASE_URL=sqlite:///./dev.db
```

### 5.4 Lancer le serveur API sur le port `8000`

```bash
uvicorn app.main:app --reload --port 8000
```

- **API :** `http://localhost:8000`
- **Documentation interactive (Swagger UI) :** `http://localhost:8000/docs`

---

## 6. Installation et démarrage du frontend (Next.js)

Dans un second terminal, placez-vous dans le dossier frontend (adaptez selon l'organisation de votre dépôt, par exemple `cd frontend` ou restez à la racine) :

### 6.1 Installer les dépendances Node.js

```bash
npm install
```

### 6.2 Configurer l'URL de l'API (`.env.local`)

Créez un fichier `.env.local` dans le dossier frontend :

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 6.3 Lancer le serveur de développement sur le port `3000`

```bash
npm run dev
```

- **Application web :** `http://localhost:3000`
- **Page de connexion :** `http://localhost:3000/connexion`

---

## 7. Identifiants de l'administrateur de test

Ouvrez `http://localhost:3000/connexion` et connectez-vous avec :

- **Courriel :** `admin@collegehorizon.edu`
- **Mot de passe :** `Admin123!` *(à adapter selon votre base d'initialisation)*

---

## 8. Exécution des tests

Depuis `backend/` avec l'environnement virtuel activé :

```bash
pytest
```

---

## 9. Points d'attention et conventions

- **Authentification (`POST /auth/login`) :** le corps JSON attendu par FastAPI utilise `email` et `password` (et non `mot_de_passe`) et renvoie `access_token` à transmettre dans l'en-tête `Authorization: Bearer <jeton>`.
- **Réponses paginées :** certains endpoints renvoient un objet `{ "items": [], "total": 0, "skip": 0, "limit": 20 }`. Côté frontend, extrayez `donnees.items` lorsque `donnees` n'est pas déjà un tableau avant d'appeler `.map()`.
- **Extensions navigateur :** certaines extensions injectant des attributs sur `<html>` en local peuvent déclencher un avertissement d'hydratation React ; désactivez l'extension concernée ou testez en navigation privée pour isoler les erreurs applicatives.

---

## 10. Structure générale du dépôt

```text
.
├── README.md
|__ .gitignore
├── backend/
│   ├── .env                  # Variables d'environnement locales (non versionné) mais .env.example est versionnée.
│   ├── dev.db                # Base SQLite locale générée au démarrage (non versionnée)
│   ├── requirements.txt
|   |__ tests/
|   |      |__ ...            # Fichiers de tests...
│   └── app/
|       |__ routers/          # 4 fichiers Python qui regroupent les routes de l'API FastAPI (__init__.py ; auth_router.py ; school_router.py ; grades_router.py )
│       ├── main.py           # Point d'entrée FastAPI et configuration CORS
│       ├── database.py       # Engine et SessionLocal SQLAlchemy 2.0
│       └── ...               # Modèles, schémas, routeurs (auth, eleves, notes, etc.)
└── frontend/                 # (ou racine Next.js selon l'organisation du dépôt)
    ├── .env.local            # NEXT_PUBLIC_API_URL=http://localhost:8000 (non versionné)
    ├── package.json
    |__ package-lock.json
    |__ CONTRAT_API.md
    |__ eslint.config.mjs
    |__ next.config.mjs
    |__ jsconfig.json
    └── app/
        ├── layout.js
        |__ favicon.ico 
        |__ globals.css
        ├── page.js
        ├── connexion/
        │   └── page.js
        └── components/
        |   ├── Boutons.js
        |   ├── Champ.js
        |   └── Message.js
        |   └── Navigation.js
        └── lib/
        |   └── api.js
        |   |__ useJeton.js
        └── (protege)/
            ├── tableau-de-bord/
            ├── eleves/
            └── notes/
            └── matieres/
            └── classes/
            └── layout.js

```

---

## 11. Workflow Git

Vérifiez vos fichiers (en laissant `.env`, `.env.local`, `*.db`, `.venv/` et `node_modules/` ignorés), puis validez et poussez :

```bash
git status
git add .
git commit -m "Docs et corrections locales FastAPI/SQLite/Next.js"
git push
```
