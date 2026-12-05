"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Navigation from "@/components/Navigation";
import { useJeton } from "@/lib/useJeton";

// Mise en page commune à toutes les pages protégées (le dossier (protege)
// regroupe les pages sans changer leur adresse). Sans jeton, on renvoie à /connexion.
export default function MiseEnPageProtegee({ children }) {
  const router = useRouter();
  const jeton = useJeton();

  useEffect(() => {
    if (jeton === null) {
      router.replace("/connexion");
    }
  }, [jeton, router]);

  if (!jeton) {
    return <p className="p-6 text-slate-700">Vérification de la connexion…</p>;
  }

  return (
    <>
      <Navigation />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
