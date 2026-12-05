"use client";

import { useCallback, useEffect, useState } from "react";
import Champ from "@/components/Champ";
import Message from "@/components/Message";
import { boutonModifier, boutonPrincipal, boutonSecondaire, boutonSupprimer } from "@/components/Boutons";
import { appelApi } from "@/lib/api";

const FORMULAIRE_VIDE = { nom: "", annee_scolaire: "" };

// Validation côté client : renvoie un objet { champ: "message" }
function valider(formulaire) {
  const erreurs = {};
  if (formulaire.nom.trim().length < 2) {
    erreurs.nom = "Le nom doit contenir au moins 2 caractères.";
  }
  const annees = formulaire.annee_scolaire.match(/^(\d{4})-(\d{4})$/);
  if (!annees || Number(annees[2]) !== Number(annees[1]) + 1) {
    erreurs.annee_scolaire = "Format attendu : 2026-2027 (deux années qui se suivent).";
  }
  return erreurs;
}

export default function PageClasses() {
  const [classes, setClasses] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE);
  const [idEnEdition, setIdEnEdition] = useState(null); // null = ajout, sinon modification
  const [erreurs, setErreurs] = useState({});
  const [message, setMessage] = useState({ type: "", texte: "" });

  const chargerClasses = useCallback(() => {
    appelApi("/classes")
      .then(setClasses)
      .catch((e) => setMessage({ type: "erreur", texte: e.message }))
      .finally(() => setChargement(false));
  }, []);

  useEffect(() => {
    chargerClasses();
  }, [chargerClasses]);

  function changerChamp(evenement) {
    setFormulaire({ ...formulaire, [evenement.target.name]: evenement.target.value });
  }

  function commencerModification(classe) {
    setIdEnEdition(classe.id);
    setFormulaire({ nom: classe.nom, annee_scolaire: classe.annee_scolaire });
    setErreurs({});
    setMessage({ type: "", texte: "" });
    document.getElementById("nom").focus();
  }

  function annuler() {
    setIdEnEdition(null);
    setFormulaire(FORMULAIRE_VIDE);
    setErreurs({});
  }

  async function enregistrer(evenement) {
    evenement.preventDefault();
    const nouvellesErreurs = valider(formulaire);
    setErreurs(nouvellesErreurs);
    if (Object.keys(nouvellesErreurs).length > 0) return;

    const donnees = { nom: formulaire.nom.trim(), annee_scolaire: formulaire.annee_scolaire };
    try {
      if (idEnEdition === null) {
        await appelApi("/classes", { methode: "POST", corps: donnees });
        setMessage({ type: "succes", texte: `La classe « ${donnees.nom} » a été ajoutée.` });
      } else {
        await appelApi(`/classes/${idEnEdition}`, { methode: "PUT", corps: donnees });
        setMessage({ type: "succes", texte: `La classe « ${donnees.nom} » a été modifiée.` });
      }
      annuler();
      chargerClasses();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  async function supprimer(classe) {
    if (!confirm(`Supprimer la classe « ${classe.nom} » ?`)) return;
    try {
      await appelApi(`/classes/${classe.id}`, { methode: "DELETE" });
      setMessage({ type: "succes", texte: `La classe « ${classe.nom} » a été supprimée.` });
      chargerClasses();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Classes</h1>

      <section aria-labelledby="titre-formulaire" className="mb-6 rounded-lg bg-white p-4 shadow">
        <h2 id="titre-formulaire" className="mb-4 text-lg font-semibold">
          {idEnEdition === null ? "Ajouter une classe" : "Modifier la classe"}
        </h2>
        <form onSubmit={enregistrer} noValidate className="grid gap-x-4 sm:grid-cols-2">
          <Champ id="nom" name="nom" label="Nom" placeholder="7e année A"
            value={formulaire.nom} onChange={changerChamp} erreur={erreurs.nom} />
          <Champ id="annee_scolaire" name="annee_scolaire" label="Année scolaire" placeholder="2026-2027"
            value={formulaire.annee_scolaire} onChange={changerChamp} erreur={erreurs.annee_scolaire} />
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={boutonPrincipal}>
              {idEnEdition === null ? "Ajouter" : "Enregistrer"}
            </button>
            {idEnEdition !== null && (
              <button type="button" onClick={annuler} className={boutonSecondaire}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </section>

      <div className="mb-4">
        <Message type={message.type}>{message.texte}</Message>
      </div>

      <section aria-labelledby="titre-liste" className="rounded-lg bg-white p-4 shadow">
        <h2 id="titre-liste" className="mb-4 text-lg font-semibold">Liste des classes</h2>
        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : classes.length === 0 ? (
          <p className="text-slate-700">Aucune classe pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-300">
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Nom</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Année scolaire</th>
                  <th scope="col" className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((classe) => (
                  <tr key={classe.id} className="border-b border-slate-200">
                    <td className="py-2 pr-2 sm:pr-4">{classe.nom}</td>
                    <td className="py-2 pr-2 sm:pr-4">{classe.annee_scolaire}</td>
                    <td className="flex flex-col gap-2 py-2 sm:flex-row">
                      <button type="button" onClick={() => commencerModification(classe)} className={boutonModifier}
                        aria-label={`Modifier la classe ${classe.nom}`}>
                        Modifier
                      </button>
                      <button type="button" onClick={() => supprimer(classe)} className={boutonSupprimer}
                        aria-label={`Supprimer la classe ${classe.nom}`}>
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
