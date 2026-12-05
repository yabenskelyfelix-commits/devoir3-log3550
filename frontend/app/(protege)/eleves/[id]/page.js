"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Message from "@/components/Message";
import { boutonSecondaire } from "@/components/Boutons";
import { appelApi } from "@/lib/api";

// Fiche d'un élève : ses informations, ses notes par matière et sa moyenne pondérée.
// [id] dans le nom du dossier : l'adresse /eleves/3 donne id = "3".
export default function PageReleve() {
  const { id } = useParams();
  const [releve, setReleve] = useState(null); // GET /eleves/{id}/releve
  const [eleve, setEleve] = useState(null); // GET /eleves/{id} (date de naissance, sexe)
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    Promise.all([appelApi(`/eleves/${id}/releve`), appelApi(`/eleves/${id}`)])
      .then(([donneesReleve, donneesEleve]) => {
        setReleve(donneesReleve);
        setEleve(donneesEleve);
      })
      .catch((e) => setErreur(e.message));
  }, [id]);

  if (erreur) {
    return (
      <>
        <Message type="erreur">{erreur}</Message>
        <Link href="/eleves" className="mt-4 inline-block text-indigo-800 underline">Retour à la liste des élèves</Link>
      </>
    );
  }

  if (!releve || !eleve) {
    return <p className="text-slate-700">Chargement du relevé…</p>;
  }

  const { notes, somme_coefficients, moyenne_ponderee } = releve;
  const sommePonderee = notes.reduce((somme, n) => somme + n.valeur * n.coefficient, 0);
  const sexe = { F: "Féminin", M: "Masculin" }[eleve.sexe] ?? eleve.sexe;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-slate-900">
          Relevé de notes : {releve.prenom} {releve.nom}
        </h1>
        <div className="flex gap-2 print:hidden">
          <button type="button" onClick={() => window.print()} className={boutonSecondaire}>Imprimer</button>
          <Link href="/eleves" className={boutonSecondaire}>Retour</Link>
        </div>
      </div>

      <section aria-labelledby="titre-infos" className="mb-6 rounded-lg bg-white p-4 shadow">
        <h2 id="titre-infos" className="mb-3 text-lg font-semibold">Informations</h2>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div><dt className="inline font-medium">Matricule : </dt><dd className="inline">{releve.matricule}</dd></div>
          <div><dt className="inline font-medium">Classe : </dt><dd className="inline">{releve.classe_nom || "—"}</dd></div>
          <div><dt className="inline font-medium">Date de naissance : </dt><dd className="inline">{eleve.date_naissance}</dd></div>
          <div><dt className="inline font-medium">Sexe : </dt><dd className="inline">{sexe}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="titre-notes" className="rounded-lg bg-white p-4 shadow">
        <h2 id="titre-notes" className="mb-3 text-lg font-semibold">Notes par matière</h2>

        {notes.length === 0 ? (
          <p className="text-slate-700">
            Aucune note pour cet élève.{" "}
            <Link href="/notes" className="text-indigo-800 underline">Saisir une note</Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-300">
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Matière</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Coefficient</th>
                  <th scope="col" className="py-2 pr-2 sm:pr-4">Note / 100</th>
                  <th scope="col" className="py-2">Note × coef.</th>
                </tr>
              </thead>
              <tbody>
                {notes.map((note) => (
                  <tr key={note.note_id} className="border-b border-slate-200">
                    <td className="py-2 pr-2 sm:pr-4">{note.matiere_nom}</td>
                    <td className="py-2 pr-2 sm:pr-4">{note.coefficient}</td>
                    <td className="py-2 pr-2 sm:pr-4">{note.valeur}</td>
                    <td className="py-2">{note.valeur * note.coefficient}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className="py-2 pr-2 sm:pr-4">Total</td>
                  <td className="py-2 pr-2 sm:pr-4">{somme_coefficients}</td>
                  <td className="py-2 pr-2 sm:pr-4"></td>
                  <td className="py-2">{sommePonderee}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <p className="mt-4 rounded-md bg-indigo-50 p-4 text-lg">
          Moyenne générale pondérée :{" "}
          <strong className="text-indigo-900">
            {moyenne_ponderee === null ? "aucune note" : `${Number(moyenne_ponderee).toFixed(2)} / 100`}
          </strong>
        </p>
      </section>
    </>
  );
}
