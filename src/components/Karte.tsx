"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { MREZE } from "@/data/sajt";
import { nagni, vrati } from "@/lib/nagni";
import { MaliPik, Mreza } from "./Znak";
import { KickOpis } from "./Uzivo";

/** Šest mreža kao ruka karata. Dele se kad uđu u ekran; sve ide kroz CSS transform. */
export default function Karte() {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.classList.add("podeljene");
        io.disconnect();
      },
      { rootMargin: "0px 0px -22% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <ul className="karte" ref={ref}>
      {MREZE.map((m, i) => (
        <li key={m.ime} style={{ "--i": i } as CSSProperties}>
          <a href={m.url} target="_blank" rel="noopener" onPointerMove={nagni} onPointerLeave={vrati}>
            <span className="deli">
              <span className="karta">
                <span className="lice">
                  <span className="ugao" aria-hidden>
                    {m.znak}
                    <MaliPik />
                  </span>
                  <Mreza ime={m.ikona} className="ikona" />
                  <span className="dno">
                    <b>{m.ime}</b>
                    <span>{m.ikona === "kick" ? <KickOpis mirno={m.opis} /> : m.opis}</span>
                  </span>
                  <span className="ugao dole" aria-hidden>
                    {m.znak}
                    <MaliPik />
                  </span>
                  <span className="odsjaj" aria-hidden />
                </span>
                <span className="poledjina" aria-hidden>
                  <span>
                    Lj
                    <MaliPik />
                  </span>
                </span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
