// Toutes les requêtes vers l'API FastAPI passent par ce fichier.

// Adresse de l'API, lue dans la variable d'environnement :
// - en local : fichier .env.local (NEXT_PUBLIC_API_URL=http://localhost:8000)
// - sur Railway : variable du service frontend
//   (NEXT_PUBLIC_API_URL=https://backend-gestion-scolaire-production.up.railway.app)
// Next.js remplace cette variable au moment du build : après l'avoir changée, il faut redéployer.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const CLE_JETON = "jeton";

// --- Jeton JWT (gardé dans le navigateur) -----------------------------------

export function lireJeton() {
  if (typeof window === "undefined") return null; // pas de localStorage côté serveur
  return localStorage.getItem(CLE_JETON);
}

export function enregistrerJeton(jeton) {
  localStorage.setItem(CLE_JETON, jeton);
}

export function supprimerJeton() {
  localStorage.removeItem(CLE_JETON);
}

// --- Appel générique ---------------------------------------------------------

// Transforme la réponse d'erreur de FastAPI en phrase lisible
function messageErreur(corps, statut) {
  if (corps && typeof corps.detail === "string") {
    return corps.detail; // 400, 401, 404 : {"detail": "message"}
  }
  if (corps && Array.isArray(corps.detail)) {
    // 422 : {"detail": [{"loc": [...], "msg": "..."}]}
    return corps.detail.map((e) => `${e.loc[e.loc.length - 1]} : ${e.msg}`).join(" ; ");
  }
  return `Erreur ${statut}`;
}

// Envoie une requête à l'API avec le jeton dans l'en-tête Authorization.
// Renvoie les données JSON, ou lève une Error avec un message clair.
export async function appelApi(chemin, { methode = "GET", corps } = {}) {
  const enTetes = {};
  const jeton = lireJeton();
  if (jeton) {
    enTetes.Authorization = `Bearer ${jeton}`;
  }
  if (corps !== undefined) {
    enTetes["Content-Type"] = "application/json";
  }

  let reponse;
  try {
    reponse = await fetch(API_URL + chemin, {
      method: methode,
      headers: enTetes,
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    });
  } catch {
    // fetch échoue sans réponse : le serveur est arrêté ou injoignable
    throw new Error("Impossible de joindre l'API. Vérifiez que le backend est lancé.");
  }

  // Jeton absent, invalide ou expiré : retour à la page de connexion
  if (reponse.status === 401 && chemin !== "/auth/login") {
    supprimerJeton();
    // Ce fichier n'est pas un composant (pas de useRouter) : rechargement complet voulu
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/connexion";
    throw new Error("Session expirée, veuillez vous reconnecter.");
  }

  if (reponse.status === 204) {
    return null; // DELETE réussi : pas de contenu
  }

  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new Error(messageErreur(donnees, reponse.status));
  }
  return donnees;
}

// --- Authentification --------------------------------------------------------

export async function connexion(email, motDePasse) {
  const donnees = await appelApi("/auth/login", {
    methode: "POST",
    corps: { email, password: motDePasse },
  });
  enregistrerJeton(donnees.access_token);
}

export function deconnexion() {
  supprimerJeton();
}
