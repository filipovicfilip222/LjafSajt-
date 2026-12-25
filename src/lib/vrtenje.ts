import type { Stage } from "./scene";

/** Vrtenje pika mišem ili prstom. prati: pik se i bez hvatanja blago okreće za mišem. */
export function vrtenje(uzmi: () => Stage | null, prati: boolean, budi = () => {}) {
  const root = document.documentElement;
  let hvatX = 0;
  let hvatT = 0;
  const pokret = (e: PointerEvent) => {
    const s = uzmi()?.st;
    if (!s) return;
    if (prati && e.pointerType === "mouse") {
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
      budi();
    }
  };
  const uhvati = (e: PointerEvent) => {
    const s = uzmi()?.st;
    if (!s || !(e.target as Element).closest?.(".slot")) return;
    s.drag = true;
    s.vel = 0;
    hvatX = e.clientX;
    hvatT = e.timeStamp;
    root.classList.add("vrti", "vrteno");
    budi();
  };
  const pusti = () => {
    const s = uzmi()?.st;
    if (!s?.drag) return;
    s.drag = false;
    s.vel = Math.max(-16, Math.min(16, s.vel));
    root.classList.remove("vrti");
    budi();
  };
  addEventListener("pointermove", pokret, { passive: true });
  addEventListener("pointerdown", uhvati, { passive: true });
  addEventListener("pointerup", pusti, { passive: true });
  addEventListener("pointercancel", pusti, { passive: true });
  return () => {
    removeEventListener("pointermove", pokret);
    removeEventListener("pointerdown", uhvati);
    removeEventListener("pointerup", pusti);
    removeEventListener("pointercancel", pusti);
  };
}
