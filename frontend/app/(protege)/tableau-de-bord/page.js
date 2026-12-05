"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Message from "@/components/Message";
import { appelApi } from "@/lib/api";

export default function PageTableauDeBord() {
  const [stats, setStats] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    appelApi("/stats")
      .then(setStats)
      .catch((e) => setErreur(e.message));
  }, []);

  const cartes = [
    { titre: "Élèves", valeur: stats?.total_eleves, lien: "/eleves" },
    { titre: "Classes", valeur: stats?.total_classes, lien: "/classes" },
    { titre: "Matières", valeur: stats?.total_matieres, lien: "/matieres" },
  ];

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Tableau de bord</h1>
      <Message type="erreur">{erreur}</Message>

      {!stats && !erreur && <p className="text-slate-700">Chargement…</p>}

      {stats && (
        <ul className="grid gap-4 sm:grid-cols-3">
          {cartes.map((carte) => (
            <li key={carte.titre}>
              <Link
                href={carte.lien}
                className="block rounded-lg bg-white p-6 shadow hover:shadow-md focus:outline-2 focus:outline-indigo-600"
              >
                <span className="block text-slate-700">{carte.titre}</span>
                <span className="block text-4xl font-bold text-indigo-800">{carte.valeur}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
