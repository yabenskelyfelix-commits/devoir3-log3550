"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Champ from "@/components/Champ";
import Message from "@/components/Message";
import { boutonModifier, boutonPrincipal, boutonSecondaire, boutonSupprimer } from "@/components/Boutons";
import { appelApi } from "@/lib/api";

function aujourdhui() {
  return new Date().toISOString().slice(0, 10); // format AAAA-MM-JJ
}

function formulaireVide(eleveId = "") {
  return { eleve_id: eleveId, matiere_id: "", valeur: "", date: aujourdhui() };
}

function extraireListe(donnees) {
  if (Array.isArray(donnees)) return donnees;
  if (Array.isArray(donnees?.items)) return donnees.items;
  return [];
}

function valider(formulaire) {
  const erreurs = {};
  if (!formulaire.eleve_id) erreurs.eleve_id = "Choisissez un élève.";
  if (!formulaire.matiere_id) erreurs.matiere_id = "Choisissez une matière.";
  const valeur = Number(formulaire.valeur);
  if (formulaire.valeur === "" || Number.isNaN(valeur) || valeur < 0 || valeur > 100) {
    erreurs.valeur = "La note doit être un nombre entre 0 et 100.";
  }
  if (!formulaire.date) erreurs.date = "La date est obligatoire.";
  return erreurs;
}

export default function PageNotes() {
  const [notes, setNotes] = useState([]);
  const [eleves, setEleves] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [filtreEleve, setFiltreEleve] = useState("");
  const [formulaire, setFormulaire] = useState(formulaireVide());
  const [idEnEdition, setIdEnEdition] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [message, setMessage] = useState({ type: "", texte: "" });

  // Élèves et matières : pour les listes déroulantes et pour afficher les noms
  useEffect(() => {
    // /eleves est paginé (20 par défaut) : on demande le maximum permis par l'API
    Promise.all([appelApi("/eleves?limit=100"), appelApi("/matieres")])
      .then(([listeEleves, listeMatieres]) => {
        setEleves(extraireListe(listeEleves));
        setMatieres(extraireListe(listeMatieres));
      })
      .catch((e) => setMessage({ type: "erreur", texte: e.message }));
  }, []);

  const chargerNotes = useCallback(() => {
    const chemin = filtreEleve ? `/notes?eleve_id=${filtreEleve}` : "/notes";
    appelApi(chemin)
      .then((donnees) => setNotes(extraireListe(donnees)))
      .catch((e) => setMessage({ type: "erreur", texte: e.message }))
      .finally(() => setChargement(false));
  }, [filtreEleve]);

  useEffect(() => {
    chargerNotes();
  }, [chargerNotes]);

  const listeEleves = extraireListe(eleves);
  const listeMatieres = extraireListe(matieres);
  const listeNotes = extraireListe(notes);

  function nomEleve(id) {
    const eleve = listeEleves.find((e) => e.id === id);
    return eleve ? `${eleve.prenom} ${eleve.nom}` : "—";
  }

  function nomMatiere(id) {
    return listeMatieres.find((m) => m.id === id)?.nom ?? "—";
  }

  function changerFiltre(evenement) {
    setFiltreEleve(evenement.target.value);
    // Pratique : l'élève choisi dans le filtre est aussi choisi dans le formulaire
    if (idEnEdition === null) {
      setFormulaire({ ...formulaire, eleve_id: evenement.target.value });
    }
  }

  function changerChamp(evenement) {
    setFormulaire({ ...formulaire, [evenement.target.name]: evenement.target.value });
  }

  function commencerModification(note) {
    setIdEnEdition(note.id);
    setFormulaire({
      eleve_id: String(note.eleve_id),
      matiere_id: String(note.matiere_id),
      valeur: String(note.valeur),
      date: note.date,
    });
    setErreurs({});
    setMessage({ type: "", texte: "" });
    document.getElementById("valeur").focus();
  }

  function annuler() {
    setIdEnEdition(null);
    setFormulaire(formulaireVide(filtreEleve));
    setErreurs({});
  }

  async function enregistrer(evenement) {
    evenement.preventDefault();
    const nouvellesErreurs = valider(formulaire);
    setErreurs(nouvellesErreurs);
    if (Object.keys(nouvellesErreurs).length > 0) return;

    const donnees = {
      eleve_id: Number(formulaire.eleve_id),
      matiere_id: Number(formulaire.matiere_id),
      valeur: Number(formulaire.valeur),
      date: formulaire.date,
    };
    const description = `${donnees.valeur}/100 en ${nomMatiere(donnees.matiere_id)} pour ${nomEleve(donnees.eleve_id)}`;
    try {
      if (idEnEdition === null) {
        await appelApi("/notes", { methode: "POST", corps: donnees });
        setMessage({ type: "succes", texte: `Note enregistrée : ${description}.` });
      } else {
        await appelApi(`/notes/${idEnEdition}`, { methode: "PUT", corps: donnees });
        setMessage({ type: "succes", texte: `Note modifiée : ${description}.` });
      }
      annuler();
      chargerNotes();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  async function supprimer(note) {
    if (!confirm(`Supprimer la note de ${nomEleve(note.eleve_id)} en ${nomMatiere(note.matiere_id)} ?`)) return;
    try {
      await appelApi(`/notes/${note.id}`, { methode: "DELETE" });
      setMessage({ type: "succes", texte: "La note a été supprimée." });
      chargerNotes();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Notes</h1>

      <section aria-labelledby="titre-formulaire" className="mb-6 rounded-lg bg-white p-4 shadow">
        <h2 id="titre-formulaire" className="mb-4 text-lg font-semibold">
          {idEnEdition === null ? "Saisir une note" : "Modifier la note"}
        </h2>
        <form onSubmit={enregistrer} noValidate className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
          <Champ id="eleve_id" name="eleve_id" label="Élève" value={formulaire.eleve_id} onChange={changerChamp} erreur={erreurs.eleve_id}>
            <option value="">Choisir un élève…</option>
            {listeEleves.map((e) => (
              <option key={e.id} value={e.id}>{e.prenom} {e.nom} ({e.matricule})</option>
            ))}
          </Champ>
          <Champ id="matiere_id" name="matiere_id" label="Matière" value={formulaire.matiere_id} onChange={changerChamp} erreur={erreurs.matiere_id}>
            <option value="">Choisir une matière…</option>
            {listeMatieres.map((m) => (
              <option key={m.id} value={m.id}>{m.nom} (coef. {m.coefficient})</option>
            ))}
          </Champ>
          <Champ id="valeur" name="valeur" label="Note sur 100" type="number" min="0" max="100" step="0.5"
            value={formulaire.valeur} onChange={changerChamp} erreur={erreurs.valeur} />
          <Champ id="date" name="date" label="Date" type="date"
            value={formulaire.date} onChange={changerChamp} erreur={erreurs.date} />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button type="submit" className={boutonPrincipal}>
              {idEnEdition === null ? "Enregistrer la note" : "Enregistrer"}
            </button>
            {idEnEdition !== null && (
              <button type="button" onClick={annuler} className={boutonSecondaire}>Annuler</button>
            )}
          </div>
        </form>
      </section>

      <div className="mb-4">
        <Message type={message.type}>{message.texte}</Message>
      </div>

      <section aria-labelledby="titre-liste" className="rounded-lg bg-white p-4 shadow">
        <h2 id="titre-liste" className="mb-4 text-lg font-semibold">Notes enregistrées</h2>

        <div className="mb-2 flex flex-wrap items-end gap-4">
          <div className="w-full sm:w-80">
            <Champ id="filtre-eleve" label="Afficher les notes de" value={filtreEleve} onChange={changerFiltre}>
              <option value="">Tous les élèves</option>
              {listeEleves.map((e) => (
                <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>
              ))}
            </Champ>
          </div>
          {filtreEleve && (
            <Link href={`/eleves/${filtreEleve}`} className="mb-6 text-indigo-800 underline">
              Voir le relevé de cet élève
            </Link>
          )}
        </div>

        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : listeNotes.length === 0 ? (
          <p className="text-slate-700">Aucune note enregistrée.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-300">
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Élève</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Matière</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Note</th>
                  <th scope="col" className="hidden py-2 pr-4 md:table-cell">Date</th>
                  <th scope="col" className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {listeNotes.map((note) => (
                  <tr key={note.id} className="border-b border-slate-200">
                    <td className="py-2 pr-2 sm:pr-4">{nomEleve(note.eleve_id)}</td>
                    <td className="py-2 pr-2 sm:pr-4">{nomMatiere(note.matiere_id)}</td>
                    <td className="py-2 pr-2 sm:pr-4">{note.valeur}</td>
                    <td className="hidden py-2 pr-4 md:table-cell">{note.date}</td>
                    <td className="flex flex-col gap-2 py-2 sm:flex-row">
                      <button type="button" onClick={() => commencerModification(note)} className={boutonModifier}
                        aria-label={`Modifier la note de ${nomEleve(note.eleve_id)} en ${nomMatiere(note.matiere_id)}`}>
                        Modifier
                      </button>
                      <button type="button" onClick={() => supprimer(note)} className={boutonSupprimer}
                        aria-label={`Supprimer la note de ${nomEleve(note.eleve_id)} en ${nomMatiere(note.matiere_id)}`}>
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