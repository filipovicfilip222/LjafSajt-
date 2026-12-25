import type { Stage } from "./scene";
import { vrtenje } from "./vrtenje";

/**
 * 3D kad korisnik traži manje pokreta (mnogi u Windowsu ugase animacije zbog performansi).
 * Raspored strane je isti kao bez 3D-a; pik samo zameni crtež na njegovom mestu i miruje dok
 * ga neko ne zavrti. Platno stoji u strani, a ne preko ekrana, i crta se samo kad ima šta da
 * se promeni. Ako 3D ne uspe, ostaje crtež.
 */
export function mirno3d(canvas: HTMLCanvasElement, primi: (g: Stage, budi: () => void) => void) {
  const root = document.documentElement;
  const kraj = document.getElementById("kraj")!;
  const mesta = [document.querySelector("#vrh .slot")!, kraj.querySelector(".slot")!];
  let g: Stage | null = null;
  let mrtvo = false;
  let dole = false;
  let raf = 0;
  let pre = 0;

  const korak = (sad: number) => {
    raf = 0;
    if (!g) return;
    const s = g.st;
    g.frame(Math.min(0.034, Math.max(0, sad - pre) / 1000));
    pre = sad;
    const krug = Math.PI * 2;
    const miruje =
      !s.drag &&
      Math.abs(s.vel) < 0.02 &&
      Math.abs(s.spin - Math.round(s.spin / krug) * krug) < 0.002 &&
      Math.abs(s.live - Number(s.liveOn)) < 0.004;
    if (!miruje) raf = requestAnimationFrame(korak);
  };
  const budi = () => {
    if (!g || raf) return;
    pre = performance.now();
    raf = requestAnimationFrame(korak);
  };

  const postavi = () => {
    if (!g) return;
    g.size();
    const r = mesta[Number(dole)].getBoundingClientRect();
    const sredina = r.top + scrollY + r.height / 2;
    const dno = kraj.getBoundingClientRect().bottom + scrollY - canvas.clientHeight;
    const vrh = dole ? Math.max(0, Math.min(sredina - canvas.clientHeight / 2, dno)) : 0;
    canvas.style.top = `${vrh}px`;
    const mesto = { x: r.left + r.width / 2, y: sredina - vrh, h: r.height };
    g.st.mode = dole ? "end" : "hero";
    if (dole) g.st.end = mesto;
    else g.st.slot = mesto;
    budi();
  };

  const io = new IntersectionObserver(([e]) => {
    dole = e.isIntersecting;
    postavi();
  });
  const ro = new ResizeObserver(postavi);
  const pukao = (e: Event) => {
    e.preventDefault();
    mrtvo = true;
    g = null;
    root.classList.remove("ima3d", "vrti");
  };
  const bezVrtenja = vrtenje(() => g, false, budi);
  canvas.addEventListener("webglcontextlost", pukao);

  import("./scene")
    .then(({ createStage }) => createStage(canvas, () => {}))
    .then((nova) => {
      if (mrtvo) return nova.dispose();
      g = nova;
      g.st.mirno = true;
      g.st.intro = 1;
      primi(g, budi);
      g.st.live = Number(g.st.liveOn);
      postavi();
      g.frame(0);
      root.classList.add("ima3d");
      io.observe(kraj);
      ro.observe(document.body);
    })
    .catch((e) => console.warn("3D nije dostupan:", e));

  return () => {
    mrtvo = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    bezVrtenja();
    canvas.removeEventListener("webglcontextlost", pukao);
    root.classList.remove("ima3d");
    g?.dispose();
    g = null;
  };
}
