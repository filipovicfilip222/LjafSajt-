"use client";

import { useUzivo } from "@/lib/uzivo";

/** Status u zaglavlju. Dok ne znamo stanje, ne piše ništa. */
export function Status() {
  const { live, gledaoci } = useUzivo();
  if (live === null) return null;
  return (
    <span className={live ? "status je" : "status"}>
      {live ? `Uživo${gledaoci ? `, gleda ${gledaoci}` : ""}` : "Trenutno nije uživo"}
    </span>
  );
}

export function KickDugme({ mirno }: { mirno: string }) {
  const { live } = useUzivo();
  return (
    <>
      {live && <i className="lampa" aria-hidden />}
      {live ? "Uživo je, gledaj" : mirno}
    </>
  );
}

export function KickOpis({ mirno }: { mirno: string }) {
  const { live } = useUzivo();
  return live ? (
    <span className="na-karti">
      <i className="lampa" aria-hidden />
      Uživo sada
    </span>
  ) : (
    <>{mirno}</>
  );
}
