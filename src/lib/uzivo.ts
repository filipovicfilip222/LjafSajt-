"use client";

import { useSyncExternalStore } from "react";

export type Uzivo = { live: boolean | null; gledaoci?: number | null; naslov?: string | null };

const PRAZNO: Uzivo = { live: null };
let stanje = PRAZNO;
let tajmer: ReturnType<typeof setInterval> | undefined;
const slusaoci = new Set<() => void>();

async function osvezi() {
  if (document.hidden) return;
  try {
    const demo = process.env.NODE_ENV !== "production" && new URLSearchParams(location.search).get("demo");
    const novo: Uzivo =
      demo === "uzivo"
        ? { live: true, gledaoci: 123, naslov: "Demo naslov strima" }
        : await fetch("/api/uzivo").then((r) => (r.ok ? r.json() : PRAZNO));
    stanje = novo;
    slusaoci.forEach((f) => f());
    // Bez Kick ključeva nema šta da se proverava ponovo.
    if (novo.live === null && tajmer) {
      clearInterval(tajmer);
      tajmer = undefined;
    }
  } catch {
    /* mreža je pala: zadrži poslednje poznato */
  }
}

function prijavi(f: () => void) {
  slusaoci.add(f);
  if (slusaoci.size === 1) {
    tajmer = setInterval(osvezi, 90_000);
    void osvezi();
  }
  return () => {
    slusaoci.delete(f);
    if (!slusaoci.size) clearInterval(tajmer);
  };
}

export const useUzivo = () => useSyncExternalStore(prijavi, () => stanje, () => PRAZNO);
