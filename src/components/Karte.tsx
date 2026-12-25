"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { MREZE } from "@/data/sajt";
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

  const nagni = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${(x * 16).toFixed(1)}deg`);
    el.style.setProperty("--rx", `${(-y * 12).toFixed(1)}deg`);
    el.style.setProperty("--sx", `${((x + 0.5) * 100).toFixed(0)}%`);
    el.style.setProperty("--sy", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const vrati = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--ry", "0deg");
    e.currentTarget.style.setProperty("--rx", "0deg");
  };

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
