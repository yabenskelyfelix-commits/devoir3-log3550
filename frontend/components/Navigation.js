"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { deconnexion } from "@/lib/api";

const LIENS = [
  { href: "/tableau-de-bord", texte: "Tableau de bord" },
  { href: "/classes", texte: "Classes" },
  { href: "/eleves", texte: "Élèves" },
  { href: "/matieres", texte: "Matières" },
  { href: "/notes", texte: "Notes" },
];

export default function Navigation() {
  const cheminActuel = usePathname();
  const router = useRouter();
  const [menuOuvert, setMenuOuvert] = useState(false);

  function seDeconnecter() {
    deconnexion();
    router.replace("/connexion");
  }

  return (
    <header className="bg-indigo-800 text-white">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3"
      >
        <Link href="/tableau-de-bord" className="text-lg font-bold">
          Collège Horizon
        </Link>

        {/* Bouton du menu, visible seulement sur téléphone */}
        <button
          type="button"
          className="rounded-md border border-white/40 px-3 py-1 md:hidden"
          aria-expanded={menuOuvert}
          aria-controls="menu-principal"
          onClick={() => setMenuOuvert(!menuOuvert)}
        >
          Menu
        </button>

        <div
          id="menu-principal"
          className={`${menuOuvert ? "flex" : "hidden"} w-full flex-col gap-1 md:flex md:w-auto md:flex-row md:items-center md:gap-2`}
        >
          {LIENS.map((lien) => {
            const actif = cheminActuel.startsWith(lien.href);
            return (
              <Link
                key={lien.href}
                href={lien.href}
                aria-current={actif ? "page" : undefined}
                onClick={() => setMenuOuvert(false)}
                className={`rounded-md px-3 py-2 hover:bg-indigo-700 ${actif ? "bg-indigo-950 font-semibold" : ""}`}
              >
                {lien.texte}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={seDeconnecter}
            className="rounded-md bg-white px-3 py-2 font-semibold text-indigo-800 hover:bg-indigo-100 md:ml-2"
          >
            Se déconnecter
          </button>
        </div>
      </nav>
    </header>
  );
}
