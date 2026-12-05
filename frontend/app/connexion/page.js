"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Message from "@/components/Message";
import { connexion } from "@/lib/api";

export default function PageConnexion() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreurs, setErreurs] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [enCours, setEnCours] = useState(false);

  // Validation côté client avant d'appeler l'API
  function valider() {
    const nouvellesErreurs = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      nouvellesErreurs.email = "Entrez une adresse courriel valide.";
    }
    if (motDePasse.length === 0) {
      nouvellesErreurs.motDePasse = "Entrez votre mot de passe.";
    }
    setErreurs(nouvellesErreurs);
    return Object.keys(nouvellesErreurs).length === 0;
  }

  async function envoyer(evenement) {
    evenement.preventDefault();
    setErreurApi("");
    if (!valider()) return;

    setEnCours(true);
    try {
      await connexion(email, motDePasse);
      router.replace("/tableau-de-bord");
    } catch (erreur) {
      setErreurApi(erreur.message);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow">
        <h1 className="mb-1 text-2xl font-bold text-indigo-800">Collège Horizon</h1>
        <p className="mb-6 text-slate-700">Connexion de l&apos;administrateur</p>

        <form onSubmit={envoyer} noValidate className="flex flex-col gap-4">
          <div>
            <label htmlFor="email" className="mb-1 block font-medium text-slate-800">
              Courriel
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(erreurs.email)}
              aria-describedby="erreur-email"
              className="w-full rounded-md border border-slate-400 px-3 py-2 focus:outline-2 focus:outline-indigo-600"
            />
            <p id="erreur-email" className="mt-1 text-sm text-red-700">{erreurs.email}</p>
          </div>

          <div>
            <label htmlFor="mot-de-passe" className="mb-1 block font-medium text-slate-800">
              Mot de passe
            </label>
            <input
              id="mot-de-passe"
              type="password"
              autoComplete="current-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              aria-invalid={Boolean(erreurs.motDePasse)}
              aria-describedby="erreur-mot-de-passe"
              className="w-full rounded-md border border-slate-400 px-3 py-2 focus:outline-2 focus:outline-indigo-600"
            />
            <p id="erreur-mot-de-passe" className="mt-1 text-sm text-red-700">{erreurs.motDePasse}</p>
          </div>

          <Message type="erreur">{erreurApi}</Message>

          <button
            type="submit"
            disabled={enCours}
            className="rounded-md bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800 disabled:bg-slate-400"
          >
            {enCours ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    </main>
  );
}
