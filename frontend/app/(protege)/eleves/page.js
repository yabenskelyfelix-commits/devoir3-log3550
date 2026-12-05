"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Champ from "@/components/Champ";
import Message from "@/components/Message";
import { boutonModifier, boutonPrincipal, boutonSecondaire, boutonSupprimer } from "@/components/Boutons";
import { appelApi } from "@/lib/api";

const FORMULAIRE_VIDE = { matricule: "", nom: "", prenom: "", date_naissance: "", sexe: "", classe_id: "" };

// Nombre d'élèves affichés par page (paramètre limit de l'API)
const TAILLE_PAGE = 10;

function extraireListe(donnees) {
  if (Array.isArray(donnees)) return donnees;
  if (Array.isArray(donnees?.items)) return donnees.items;
  return [];
}

function valider(formulaire) {
  const erreurs = {};
  if (formulaire.matricule.trim().length < 2) erreurs.matricule = "Le matricule est obligatoire.";
  if (formulaire.nom.trim().length < 2) erreurs.nom = "Le nom doit contenir au moins 2 caractères.";
  if (formulaire.prenom.trim().length < 2) erreurs.prenom = "Le prénom doit contenir au moins 2 caractères.";
  if (!formulaire.date_naissance) {
    erreurs.date_naissance = "La date de naissance est obligatoire.";
  } else if (new Date(formulaire.date_naissance) > new Date()) {
    erreurs.date_naissance = "La date de naissance ne peut pas être dans le futur.";
  }
  if (!formulaire.sexe) erreurs.sexe = "Choisissez le sexe.";
  if (!formulaire.classe_id) erreurs.classe_id = "Choisissez une classe.";
  return erreurs;
}

export default function PageEleves() {
  const [eleves, setEleves] = useState([]);
  const [classes, setClasses] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [filtreClasse, setFiltreClasse] = useState("");
  const [recherche, setRecherche] = useState("");
  const [page, setPage] = useState(0); // numéro de page, à partir de 0
  const [total, setTotal] = useState(0); // nombre total d'élèves trouvés
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE);
  const [idEnEdition, setIdEnEdition] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [message, setMessage] = useState({ type: "", texte: "" });

  // Les classes servent au filtre, au formulaire et à afficher le nom de la classe
  useEffect(() => {
    appelApi("/classes")
      .then((donnees) => setClasses(extraireListe(donnees)))
      .catch((e) => setMessage({ type: "erreur", texte: e.message }));
  }, []);

  // Liste des élèves, filtrée et paginée par l'API (paramètres classe_id, q, skip, limit).
  // L'API renvoie { items: [...], total, skip, limit }.
  const chargerEleves = useCallback(() => {
    const parametres = new URLSearchParams();
    if (filtreClasse) parametres.set("classe_id", filtreClasse);
    if (recherche.trim()) parametres.set("q", recherche.trim());
    parametres.set("skip", page * TAILLE_PAGE);
    parametres.set("limit", TAILLE_PAGE);
    appelApi(`/eleves?${parametres}`)
      .then((donnees) => {
        const liste = extraireListe(donnees);
        setEleves(liste);
        setTotal(donnees?.total ?? liste.length);
      })
      .catch((e) => setMessage({ type: "erreur", texte: e.message }))
      .finally(() => setChargement(false));
  }, [filtreClasse, recherche, page]);

  const nombrePages = Math.max(1, Math.ceil(total / TAILLE_PAGE));

  // On attend 300 ms après la dernière lettre tapée avant d'interroger l'API
  useEffect(() => {
    const minuterie = setTimeout(chargerEleves, 300);
    return () => clearTimeout(minuterie);
  }, [chargerEleves]);

  function nomDeLaClasse(classeId) {
    return classes.find((c) => c.id === classeId)?.nom ?? "—";
  }

  function changerChamp(evenement) {
    setFormulaire({ ...formulaire, [evenement.target.name]: evenement.target.value });
  }

  function commencerModification(eleve) {
    setIdEnEdition(eleve.id);
    setFormulaire({
      matricule: eleve.matricule,
      nom: eleve.nom,
      prenom: eleve.prenom,
      date_naissance: eleve.date_naissance,
      sexe: eleve.sexe,
      classe_id: String(eleve.classe_id),
    });
    setErreurs({});
    setMessage({ type: "", texte: "" });
    document.getElementById("matricule").focus();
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

    const donnees = {
      matricule: formulaire.matricule.trim(),
      nom: formulaire.nom.trim(),
      prenom: formulaire.prenom.trim(),
      date_naissance: formulaire.date_naissance,
      sexe: formulaire.sexe,
      classe_id: Number(formulaire.classe_id),
    };
    const nomComplet = `${donnees.prenom} ${donnees.nom}`;
    try {
      if (idEnEdition === null) {
        await appelApi("/eleves", { methode: "POST", corps: donnees });
        setMessage({ type: "succes", texte: `L'élève ${nomComplet} a été ajouté(e).` });
      } else {
        await appelApi(`/eleves/${idEnEdition}`, { methode: "PUT", corps: donnees });
        setMessage({ type: "succes", texte: `L'élève ${nomComplet} a été modifié(e).` });
      }
      annuler();
      chargerEleves();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  async function supprimer(eleve) {
    if (!confirm(`Supprimer l'élève ${eleve.prenom} ${eleve.nom} ?`)) return;
    try {
      await appelApi(`/eleves/${eleve.id}`, { methode: "DELETE" });
      setMessage({ type: "succes", texte: `L'élève ${eleve.prenom} ${eleve.nom} a été supprimé(e).` });
      chargerEleves();
    } catch (e) {
      setMessage({ type: "erreur", texte: e.message });
    }
  }

  const listeEleves = extraireListe(eleves);

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Élèves</h1>

      <section aria-labelledby="titre-formulaire" className="mb-6 rounded-lg bg-white p-4 shadow">
        <h2 id="titre-formulaire" className="mb-4 text-lg font-semibold">
          {idEnEdition === null ? "Ajouter un élève" : "Modifier l'élève"}
        </h2>
        <form onSubmit={enregistrer} noValidate className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
          <Champ id="matricule" name="matricule" label="Matricule" placeholder="CH-001"
            value={formulaire.matricule} onChange={changerChamp} erreur={erreurs.matricule} />
          <Champ id="nom" name="nom" label="Nom" autoComplete="off"
            value={formulaire.nom} onChange={changerChamp} erreur={erreurs.nom} />
          <Champ id="prenom" name="prenom" label="Prénom" autoComplete="off"
            value={formulaire.prenom} onChange={changerChamp} erreur={erreurs.prenom} />
          <Champ id="date_naissance" name="date_naissance" label="Date de naissance" type="date"
            value={formulaire.date_naissance} onChange={changerChamp} erreur={erreurs.date_naissance} />
          <Champ id="sexe" name="sexe" label="Sexe" value={formulaire.sexe} onChange={changerChamp} erreur={erreurs.sexe}>
            <option value="">Choisir…</option>
            <option value="F">Féminin</option>
            <option value="M">Masculin</option>
          </Champ>
          <Champ id="classe_id" name="classe_id" label="Classe" value={formulaire.classe_id} onChange={changerChamp} erreur={erreurs.classe_id}>
            <option value="">Choisir une classe…</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.nom}</option>
            ))}
          </Champ>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" className={boutonPrincipal}>
              {idEnEdition === null ? "Ajouter" : "Enregistrer"}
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
        <h2 id="titre-liste" className="mb-4 text-lg font-semibold">Liste des élèves</h2>

        <div className="mb-2 grid gap-x-4 sm:grid-cols-2">
          <Champ id="recherche" label="Rechercher par nom" type="search" placeholder="Ex. Joseph"
            value={recherche} onChange={(e) => { setRecherche(e.target.value); setPage(0); }} />
          <Champ id="filtre-classe" label="Filtrer par classe" value={filtreClasse}
            onChange={(e) => { setFiltreClasse(e.target.value); setPage(0); }}>
            <option value="">Toutes les classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.nom}</option>
            ))}
          </Champ>
        </div>

        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : listeEleves.length === 0 ? (
          <p className="text-slate-700">Aucun élève ne correspond.</p>
        ) : (
          <div className="overflow-x-auto">
            <p className="mb-2 text-sm text-slate-700" aria-live="polite">{total} élève(s)</p>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-300">
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Matricule</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Nom et prénom</th>
                  <th scope="col" className="hidden py-2 pr-4 md:table-cell">Classe</th>
                  <th scope="col" className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {listeEleves.map((eleve) => (
                  <tr key={eleve.id} className="border-b border-slate-200">
                    <td className="py-2 pr-2 sm:pr-4">{eleve.matricule}</td>
                    <td className="py-2 pr-2 sm:pr-4">
                      <Link href={`/eleves/${eleve.id}`} className="font-medium text-indigo-800 underline hover:text-indigo-950">
                        {eleve.prenom} {eleve.nom}
                      </Link>
                    </td>
                    <td className="hidden py-2 pr-4 md:table-cell">{eleve.classe_nom ?? nomDeLaClasse(eleve.classe_id)}</td>
                    <td className="flex flex-col gap-2 py-2 sm:flex-row">
                      <button type="button" onClick={() => commencerModification(eleve)} className={boutonModifier}
                        aria-label={`Modifier l'élève ${eleve.prenom} ${eleve.nom}`}>
                        Modifier
                      </button>
                      <button type="button" onClick={() => supprimer(eleve)} className={boutonSupprimer}
                        aria-label={`Supprimer l'élève ${eleve.prenom} ${eleve.nom}`}>
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <nav aria-label="Pagination des élèves" className="mt-4 flex items-center justify-between gap-2">
              <button type="button" onClick={() => setPage(page - 1)} disabled={page === 0}
                className={boutonSecondaire + " disabled:cursor-not-allowed disabled:opacity-50"}>
                Précédent
              </button>
              <span className="text-sm text-slate-700">Page {page + 1} sur {nombrePages}</span>
              <button type="button" onClick={() => setPage(page + 1)} disabled={page + 1 >= nombrePages}
                className={boutonSecondaire + " disabled:cursor-not-allowed disabled:opacity-50"}>
                Suivant
              </button>
            </nav>
          </div>
        )}
      </section>
    </>
  );
}