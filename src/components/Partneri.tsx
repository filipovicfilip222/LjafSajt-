"use client";

import type { CSSProperties } from "react";
import type { Partner } from "@/data/sajt";
import { nagni, vrati } from "@/lib/nagni";

/** Prvo što se vidi kad se uroni u pik. Dolazak iz dubine vodi Scena preko --u (0 do 1). */
export default function Partneri({ lista }: { lista: Partner[] }) {
  return (
    <div className="ulaz">
      <span id="partneri" className="sidro" />
      <section className="partneri" aria-labelledby="partneri-naslov">
        <div className="oznaka">
          <h2 id="partneri-naslov">Partneri</h2>
          <p>Reklama, 18+</p>
        </div>
        <ul>
          {lista.map((p, i) => (
            <li key={p.ime} style={{ "--i": i, "--s": i - (lista.length - 1) / 2 } as CSSProperties}>
              <a href={p.url} target="_blank" rel="sponsored noopener" onPointerMove={nagni} onPointerLeave={vrati}>
                <span className="plocica">
                  <span className="logo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.logo.src} width={p.logo.w} height={p.logo.h} alt={p.ime} style={{ "--l": p.logo.udeo } as CSSProperties} />
                  </span>
                  <span className="opis">{p.opis}</span>
                  <em>
                    {p.dugme} <i aria-hidden>↗</i>
                  </em>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="napomena">
          Ovo su partnerski linkovi i Ljaf od njih može imati proviziju. Važe uslovi svakog sajta. Klađenje i otvaranje
          kutija mogu da izazovu zavisnost.
        </p>
      </section>
    </div>
  );
}
