"use client";

import { useEffect, useRef } from "react";
import type { Stage } from "@/lib/scene";
import { useUzivo } from "@/lib/uzivo";
import { SILUETA } from "@/data/pik";
import { Pik } from "./Znak";

/** Najkraće trajanje crtanja konture, da se pokret vidi i na brzoj vezi. */
const CRTANJE_MS = 1000;
/** Ako 3D ne stigne do ovde, sajt se otvara sa crtežom, a 3D se ne čeka. */
const STRPLJENJE_MS = 9000;

/** Deo puta kroz prvi ekran od kog partneri počinju da izlaze, i od kog je sve crno. */
const ULAZ = 0.84;
const UNUTRA = 0.94;

/**
 * Prvo crtanje pločica i karata traži da grafička kartica pripremi efekte, i to ume da traje
 * 200 ms. Zato se jednom iscrtaju nevidljivo dok traje loading, da skrol posle ne trzne.
 */
function zagrej() {
  const z = document.createElement("div");
  z.className = "zagrevanje";
  z.inert = true;
  for (const izbor of [".partneri", ".karte"]) {
    const el = document.querySelector(izbor)?.cloneNode(true) as HTMLElement | undefined;
    if (!el) continue;
    el.classList.add("podeljene");
    el.removeAttribute("aria-labelledby");
    el.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    z.append(el);
  }
  document.body.append(z);
  return () => z.remove();
}

export default function Scena() {
  const platno = useRef<HTMLCanvasElement>(null);
  const loader = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const { live } = useUzivo();

  useEffect(() => {
    if (stage.current) stage.current.st.liveOn = live === true;
    document.documentElement.classList.toggle("uzivo", live === true);
  }, [live]);

  useEffect(() => {
    const root = document.documentElement;
    const canvas = platno.current!;
    const load = loader.current!;
    const bez3d = () => {
      root.classList.add("bez3d", "spremno");
      document.querySelector(".zagrevanje")?.remove();
    };
    if (root.classList.contains("bez3d")) return bez3d();

    let mrtvo = false;
    let raf = 0;
    let meta = 0; // stvarni napredak
    let p = 0; // prikazani napredak
    let gotova: Stage | null = null;
    let pusteno = false;
    // Osvežena strana negde u sredini: bez uvoda, sadržaj odmah.
    const usred = scrollY > innerHeight * 0.5;
    if (usred) root.classList.add("spremno");
    let pre = performance.now();
    const start = pre;
    const video = usred || root.classList.contains("vidjeno");

    const hero = document.getElementById("vrh")!;
    const lepljivo = hero.querySelector<HTMLElement>(".kadar")!;
    const tekst = hero.querySelector<HTMLElement>(".uvod")!;
    const slot = hero.querySelector<HTMLElement>(".slot")!;
    const savet = slot.querySelector<HTMLElement>(".savet")!;
    const ulaz = document.querySelector<HTMLElement>(".ulaz");
    const kraj = document.getElementById("kraj")!;
    const krajSlot = kraj.querySelector<HTMLElement>(".slot")!;
    const kontura = load.querySelector<SVGSVGElement>("svg")!;

    let vh = 1;
    let put = 1;
    let krajVrh = 0;
    let krajY = 0;
    let sirina = 0;
    let visina = 0;

    const meriPut = () => (put = Math.max(1, hero.offsetHeight - lepljivo.offsetHeight));
    meriPut();

    /** Partneri stižu iz dubine dok kamera pada u crno; od UNUTRA je crna podloga preko 3D-a. */
    let u = -1;
    const uroni = (t: number) => {
      const novo = Math.min(1, Math.max(0, (t - ULAZ) / (1 - ULAZ)));
      if (novo === u) return;
      u = novo;
      ulaz?.style.setProperty("--u", u.toFixed(4));
      root.classList.toggle("unutra", t >= UNUTRA);
    };

    const meri = () => {
      meriPut();
      if (!gotova) return;
      const s = gotova.st;
      gotova.size();
      sirina = innerWidth;
      visina = innerHeight;
      vh = innerHeight;
      const y = scrollY;
      krajVrh = kraj.getBoundingClientRect().top + y;
      const b = lepljivo.getBoundingClientRect();
      const r = slot.getBoundingClientRect();
      s.slot = { x: r.left + r.width / 2, y: r.top - b.top + r.height / 2, h: r.height };
      const k = kontura.getBoundingClientRect();
      if (k.height) s.boot = { x: k.left + k.width / 2, y: k.top + k.height / 2, h: k.height };
      const e = krajSlot.getBoundingClientRect();
      krajY = e.top + y + e.height / 2;
      s.end = { x: e.left + e.width / 2, y: krajY - y, h: e.height };
    };

    const petlja = (sad: number) => {
      raf = requestAnimationFrame(petlja);
      const dt = Math.min(0.1, (sad - pre) / 1000);
      pre = sad;

      if (!pusteno) {
        const najvise = video ? 1 : (sad - start) / CRTANJE_MS;
        p = Math.min(p + (meta - p) * (1 - Math.exp(-9 * dt)) + 0.002, najvise, meta || 0.04);
        if (meta >= 1 && (p > 0.985 || video)) p = 1;
        load.style.setProperty("--p", p.toFixed(4));
        load.style.opacity = scrollY > innerHeight * 0.6 ? "0" : "1";
        uroni(Math.min(1, scrollY / put));
        if (p >= 1 && gotova) pusti();
        return;
      }

      const g = gotova!;
      const s = g.st;
      const y = scrollY;
      const uKraju = y + vh > krajVrh;
      const pokriveno = ulaz ? put : put + vh; // odavde crna podloga pokriva ceo 3D
      if (uKraju && y >= pokriveno && s.p < 1) {
        s.p = 1; // skok pravo na kraj strane
        uroni(1);
      }
      const prosao = y >= pokriveno && s.p === 1;
      if (prosao && !uKraju) return;

      s.mode = uKraju && prosao ? "end" : "hero";
      s.scroll = Math.min(1, Math.max(0, y / put));
      s.end.y = krajY - y;
      if (s.mode === "hero") {
        const t = Math.min(1, Math.max(0, (s.p - 0.03) / 0.16));
        tekst.style.opacity = String(1 - t);
        tekst.style.transform = `translate3d(0, ${(-t * 6).toFixed(2)}vh, 0)`;
        tekst.style.pointerEvents = t > 0.6 ? "none" : "";
        savet.style.visibility = t > 0 ? "hidden" : "";
      }
      g.frame(dt, !ulaz || s.mode === "end" || s.p < UNUTRA);
      uroni(s.p);
    };

    const pusti = () => {
      pusteno = true;
      meri();
      gotova!.st.introMs = video ? 1300 : 2100;
      gotova!.st.introOn = true;
      if (usred) {
        gotova!.st.intro = 1;
        gotova!.st.p = Math.min(1, scrollY / put);
      }
      gotova!.frame(0);
      root.classList.add("spremno", "ima3d");
      ohladi();
      try {
        sessionStorage.setItem("ljaf", "1");
      } catch {}
    };

    const strpljenje = setTimeout(() => {
      if (pusteno) return;
      mrtvo = true;
      cancelAnimationFrame(raf);
      bez3d();
    }, STRPLJENJE_MS);

    // Tastatura: fokus na dugme iz uvoda vraća i sam uvod u kadar.
    const fokus = () => {
      if (scrollY > innerHeight * 0.15) scrollTo({ top: 0 });
    };
    tekst.addEventListener("focusin", fokus);
    const fokusPartneri = () => {
      if (scrollY < put) scrollTo({ top: put + 2 });
    };
    ulaz?.addEventListener("focusin", fokusPartneri);

    /* --- pokret i vrtenje --- */
    let hvatX = 0;
    let hvatT = 0;
    const pokret = (e: PointerEvent) => {
      const s = gotova?.st;
      if (!s) return;
      if (e.pointerType === "mouse") {
        s.tx = (e.clientX / innerWidth) * 2 - 1;
        s.ty = (e.clientY / innerHeight) * 2 - 1;
      }
      if (s.drag) {
        const d = ((e.clientX - hvatX) / Math.min(innerWidth, 900)) * 7;
        const dt = Math.max(8, e.timeStamp - hvatT) / 1000;
        s.spin += d;
        s.vel = s.vel * 0.6 + (d / dt) * 0.4;
        hvatX = e.clientX;
        hvatT = e.timeStamp;
      }
    };
    const uhvati = (e: PointerEvent) => {
      if (!gotova || !(e.target as Element).closest?.(".slot")) return;
      gotova.st.drag = true;
      gotova.st.vel = 0;
      hvatX = e.clientX;
      hvatT = e.timeStamp;
      root.classList.add("vrti", "vrteno");
    };
    const pusti3d = () => {
      if (!gotova?.st.drag) return;
      gotova.st.drag = false;
      gotova.st.vel = Math.max(-16, Math.min(16, gotova.st.vel));
      root.classList.remove("vrti");
    };

    const promena = () => {
      // Traka pregledača na telefonu menja samo visinu; to ne sme da trza scenu.
      if (innerWidth === sirina && Math.abs(innerHeight - visina) < 140) {
        vh = innerHeight;
        return;
      }
      meri();
    };
    const pukao = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      root.classList.remove("ima3d");
      bez3d();
    };

    addEventListener("pointermove", pokret, { passive: true });
    addEventListener("pointerdown", uhvati, { passive: true });
    addEventListener("pointerup", pusti3d, { passive: true });
    addEventListener("pointercancel", pusti3d, { passive: true });
    addEventListener("resize", promena);
    canvas.addEventListener("webglcontextlost", pukao);
    const ro = new ResizeObserver(() => pusteno && meri());
    ro.observe(document.body);

    raf = requestAnimationFrame(petlja);
    const ohladi = usred ? () => {} : zagrej();

    import("@/lib/scene")
      .then(({ createStage }) => {
        meta = 0.2;
        return createStage(canvas, (t) => (meta = Math.max(meta, 0.2 + t * 0.8)));
      })
      .then((g) => {
        if (mrtvo) return g.dispose();
        gotova = g;
        stage.current = g;
        g.st.liveOn = root.classList.contains("uzivo");
        meta = 1;
      })
      .catch((e) => {
        console.warn("3D nije dostupan:", e);
        clearTimeout(strpljenje);
        cancelAnimationFrame(raf);
        bez3d();
      });

    return () => {
      mrtvo = true;
      clearTimeout(strpljenje);
      cancelAnimationFrame(raf);
      ohladi();
      ro.disconnect();
      tekst.removeEventListener("focusin", fokus);
      ulaz?.removeEventListener("focusin", fokusPartneri);
      root.classList.remove("unutra");
      removeEventListener("pointermove", pokret);
      removeEventListener("pointerdown", uhvati);
      removeEventListener("pointerup", pusti3d);
      removeEventListener("pointercancel", pusti3d);
      removeEventListener("resize", promena);
      canvas.removeEventListener("webglcontextlost", pukao);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  return (
    <>
      <canvas ref={platno} className="platno" aria-hidden />
      <div ref={loader} className="loader" role="status">
        <svg viewBox="-100 -100 200 200" aria-hidden>
          <path className="trag" d={SILUETA} pathLength={1} />
          <path className="crta" d={SILUETA} pathLength={1} />
        </svg>
        <Pik className="puno" />
        <p>Mešam karte</p>
      </div>
    </>
  );
}
