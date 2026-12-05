"use client";

import { useCallback, useEffect, useState } from "react";
import Champ from "@/components/Champ";
import Message from "@/components/Message";
import { boutonModifier, boutonPrincipal, boutonSecondaire, boutonSupprimer } from "@/components/Boutons";
import { appelApi } from "@/lib/api";

const FORMULAIRE_VIDE = { nom: "", coefficient: "" };

function valider(formulaire) {
  const erreurs = {};
  if (formulaire.nom.trim().length < 2) {
    erreurs.nom = "Le nom doit contenir au moins 2 caractères.";
  }
  const coefficient = Number(formulaire.coefficient);
  if (!Number.isInteger(coefficient) || coefficient < 1 || coefficient > 10) {
    erreurs.coefficient = "Le coefficient doit être un nombre entier entre 1 et 10.";
  }
  return erreurs;
}

export default function PageMatieres() {
  const [matieres, setMatieres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE);
  const [idEnEdition, setIdEnEdition] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [message, setMessage] = useState({ type: "", texte: "" });

  const chargerMatieres = useCallback(() => {
    appelApi("/matieres")
      .then(setMatieres)
      .catch((e) => setMessage({ type: "erreur", texte: e.message }))
      .finally(() => setChargement(false));
  }, []);

  useEffect(() => {
    chargerMatieres();
  }, [chargerMatieres]);

  function changerChamp(evenement) {
    setFormulaire({ ...formulaire, [evenement.target.name]: evenement.target.value });
  }

  function commencerModification(matiere) {
    setIdEnEdition(matiere.id);
    setFormulaire({ nom: matiere.nom, coefficient: String(matiere.coefficient) });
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

    const donnees = { nom: formulaire.nom.trim(), coefficient: Number(formulaire.coefficient) };
    try {
      if (idEnEdition === null) {
        await appelApi("/matieres", { methode: "POST", corps: donnees });
        setMessage({ type: "succes", texte: `La matière « ${donnees.nom} » a été ajoutée.` });
      } else {
        await appelApi(`/matieres/${idEnEdition}`, { methode: "PUT", corps: donnees });
        setMessage({ type: "succes", texte: `La matière « ${donnees.nom} » a été modifiée.` });
      }
      annuler();
      chargerMatieres();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  async function supprimer(matiere) {
    if (!confirm(`Supprimer la matière « ${matiere.nom} » ?`)) return;
    try {
      await appelApi(`/matieres/${matiere.id}`, { methode: "DELETE" });
      setMessage({ type: "succes", texte: `La matière « ${matiere.nom} » a été supprimée.` });
      chargerMatieres();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Matières</h1>

      <section aria-labelledby="titre-formulaire" className="mb-6 rounded-lg bg-white p-4 shadow">
        <h2 id="titre-formulaire" className="mb-4 text-lg font-semibold">
          {idEnEdition === null ? "Ajouter une matière" : "Modifier la matière"}
        </h2>
        <form onSubmit={enregistrer} noValidate className="grid gap-x-4 sm:grid-cols-2">
          <Champ id="nom" name="nom" label="Nom" placeholder="Mathématiques"
            value={formulaire.nom} onChange={changerChamp} erreur={erreurs.nom} />
          <Champ id="coefficient" name="coefficient" label="Coefficient" type="number" min="1" max="10" step="1"
            value={formulaire.coefficient} onChange={changerChamp} erreur={erreurs.coefficient} />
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
        <h2 id="titre-liste" className="mb-4 text-lg font-semibold">Liste des matières</h2>
        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : matieres.length === 0 ? (
          <p className="text-slate-700">Aucune matière pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-300">
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Nom</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Coefficient</th>
                  <th scope="col" className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {matieres.map((matiere) => (
                  <tr key={matiere.id} className="border-b border-slate-200">
                    <td className="py-2 pr-2 sm:pr-4">{matiere.nom}</td>
                    <td className="py-2 pr-2 sm:pr-4">{matiere.coefficient}</td>
                    <td className="flex flex-col gap-2 py-2 sm:flex-row">
                      <button type="button" onClick={() => commencerModification(matiere)} className={boutonModifier}
                        aria-label={`Modifier la matière ${matiere.nom}`}>
                        Modifier
                      </button>
                      <button type="button" onClick={() => supprimer(matiere)} className={boutonSupprimer}
                        aria-label={`Supprimer la matière ${matiere.nom}`}>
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
