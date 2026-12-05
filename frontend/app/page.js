"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { lireJeton } from "@/lib/api";

// Page d'accueil « / » : redirige vers le tableau de bord ou la connexion.
export default function Accueil() {
  const router = useRouter();

  useEffect(() => {
    router.replace(lireJeton() ? "/tableau-de-bord" : "/connexion");
  }, [router]);

  return <p className="p-6 text-slate-700">Redirection…</p>;
}
