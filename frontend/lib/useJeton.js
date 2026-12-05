"use client";

import { useSyncExternalStore } from "react";
import { lireJeton } from "@/lib/api";

// localStorage n'émet pas d'événement dans l'onglet courant : rien à écouter.
function sAbonner() {
  return () => {};
}

// Renvoie le jeton (texte), null s'il n'y en a pas, ou undefined pendant le
// rendu sur le serveur (où localStorage n'existe pas).
export function useJeton() {
  return useSyncExternalStore(sAbonner, lireJeton, () => undefined);
}
