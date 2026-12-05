# Frontend – Gestion scolaire du Collège Horizon

Interface web de l'application de gestion scolaire (projet final LOG3550).
Elle permet à l'administrateur de se connecter, puis de gérer les classes, les élèves, les matières
et les notes, et d'afficher le relevé de notes d'un élève avec sa moyenne pondérée.
Toutes les données viennent de l'API FastAPI du dossier `backend/`.

Responsable du frontend : Jackensly Charles.

## Technologies

- [Next.js](https://nextjs.org/) 16 avec l'App Router (JavaScript)
- [React](https://react.dev/) 19
- [Tailwind CSS](https://tailwindcss.com/) 4
- ESLint (configuration `eslint-config-next`)

## Prérequis

- **Node.js 20.9 ou plus** (vérifier avec `node --version`) et npm
- L'API FastAPI lancée (par défaut sur `http://localhost:8000`), voir le README du dossier `backend/`

## Installation et lancement

Depuis la racine du dépôt :

```bash
cd frontend
npm install
```

Créer le fichier de configuration local à partir du modèle :

```bash
# Windows (PowerShell)
Copy-Item .env.example .env.local
# macOS / Linux
cp .env.example .env.local
```

Le fichier `.env.local` contient l'adresse de l'API :

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Lancer le serveur de développement :

```bash
npm run dev
```

Puis ouvrir **http://localhost:3000** et se connecter avec l'administrateur de test (voir le README principal du dépôt).

Autres commandes :

| Commande | Rôle |
|---|---|
| `npm run build` | compile la version de production |
| `npm start` | lance la version compilée (après `npm run build`) |
| `npm run lint` | vérifie le code avec ESLint |

> Si la variable `NEXT_PUBLIC_API_URL` change, il faut relancer `npm run dev` (elle est lue au démarrage).

## Pages

| Adresse | Page | Rôle |
|---|---|---|
| `/connexion` | Connexion | courriel et mot de passe de l'administrateur |
| `/tableau-de-bord` | Tableau de bord | nombre d'élèves, de classes et de matières |
| `/classes` | Classes | ajouter, afficher, modifier, supprimer une classe |
| `/eleves` | Élèves | ajouter, afficher, modifier, supprimer ; filtre par classe et recherche par nom |
| `/eleves/[id]` | Fiche élève | informations, notes par matière et moyenne générale pondérée |
| `/matieres` | Matières | ajouter, afficher, modifier, supprimer une matière et son coefficient |
| `/notes` | Notes | saisir une note sur 100, la modifier ou la supprimer |

Toutes les pages sauf `/connexion` sont protégées : sans jeton, l'utilisateur est renvoyé à la page de connexion.

## Structure

```
frontend/
├── app/
│   ├── layout.js                 mise en page générale (langue, titre)
│   ├── page.js                   « / » : redirige vers le tableau de bord ou la connexion
│   ├── connexion/page.js         page de connexion
│   └── (protege)/                pages réservées à l'administrateur connecté
│       ├── layout.js             vérifie le jeton, affiche la navigation
│       ├── tableau-de-bord/page.js
│       ├── classes/page.js
│       ├── eleves/page.js
│       ├── eleves/[id]/page.js   fiche et relevé de notes d'un élève
│       ├── matieres/page.js
│       └── notes/page.js
├── components/
│   ├── Navigation.js             barre de navigation et bouton de déconnexion
│   ├── Champ.js                  champ de formulaire accessible (label, erreur)
│   ├── Message.js                message de succès ou d'erreur
│   └── Boutons.js                styles communs des boutons
├── lib/
│   ├── api.js                    appels à l'API, jeton JWT, messages d'erreur
│   └── useJeton.js               lit le jeton dans le navigateur
├── CONTRAT_API.md                routes et champs attendus de l'API
└── .env.example                  modèle de configuration (NEXT_PUBLIC_API_URL)
```

## Fonctionnement

- **Appels à l'API** : toutes les requêtes passent par `appelApi()` dans `lib/api.js`. L'adresse de
  l'API vient de `NEXT_PUBLIC_API_URL`. Les échanges se font en JSON.
- **Authentification** : `POST /auth/login` renvoie un jeton JWT, gardé dans le `localStorage`
  du navigateur. Il est envoyé dans l'en-tête `Authorization: Bearer <jeton>` de chaque requête.
  Si l'API répond 401 (jeton absent ou expiré), le jeton est effacé et l'utilisateur revient à
  la connexion. Le bouton « Se déconnecter » efface aussi le jeton.
- **Formulaires** : chaque formulaire est validé dans le navigateur avant l'envoi (champs
  obligatoires, note entre 0 et 100, coefficient entier, année scolaire au format 2026-2027…).
  Les erreurs de l'API (par exemple un nom déjà utilisé) sont affichées dans un message rouge,
  les réussites dans un message vert.
- **Accessibilité** : chaque champ a un `label` relié, les erreurs sont reliées au champ par
  `aria-describedby` et annoncées aux lecteurs d'écran, la page active est indiquée par
  `aria-current`, tout se fait au clavier et les couleurs ont un contraste suffisant.
- **Responsive** : mise en page en une colonne sur téléphone avec un bouton « Menu »,
  plusieurs colonnes sur ordinateur (classes Tailwind `sm:`, `md:`, `lg:`).

## Sécurité

Aucun secret n'est versionné : le fichier `.env.local` est ignoré par Git, seul `.env.example`
est dans le dépôt. Le frontend ne stocke pas le mot de passe ; il ne garde que le jeton JWT.
