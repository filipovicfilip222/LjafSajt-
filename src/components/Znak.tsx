import { IKONE, MALI_PIK, type Ikona } from "@/data/ikone";
import { LAK, LINIJA, POTPIS, SILUETA } from "@/data/pik";

/** Putanje se u HTML upisuju jednom, svuda drugde ide <use>. Boje obruba i crte ispod oka
    stižu spolja kroz --obrub i --linija, jer CSS selektori ne ulaze u <use>. */
export function Simboli() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <symbol id="s-lak" viewBox="-100 -100 200 200" overflow="visible">
        <path d={SILUETA} fill="#efeeea" style={{ stroke: "var(--obrub, none)", strokeWidth: 7, strokeLinejoin: "round" }} />
        <path d={LAK} fillRule="evenodd" fill="#0a0a0b" />
        <path d={LINIJA} style={{ fill: "var(--linija, #0a0a0b)" }} />
      </symbol>
      <symbol id="s-potpis" viewBox={`0 0 ${POTPIS.w} ${POTPIS.h}`}>
        <path d={POTPIS.d} fillRule="evenodd" fill="currentColor" />
      </symbol>
      <symbol id="s-pik" viewBox="0 0 100 110">
        <path d={MALI_PIK} fill="currentColor" />
      </symbol>
    </svg>
  );
}

export const Pik = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="-100 -100 200 200" aria-hidden>
    <use href="#s-lak" x="-100" y="-100" width="200" height="200" />
  </svg>
);

export const MaliPik = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 110" aria-hidden>
    <use href="#s-pik" />
  </svg>
);

export const Potpis = ({ className }: { className?: string }) => (
  <svg className={className} viewBox={`0 0 ${POTPIS.w} ${POTPIS.h}`} aria-hidden>
    <use href="#s-potpis" />
  </svg>
);

export const Mreza = ({ ime, className }: { ime: Ikona; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden>
    <path d={IKONE[ime]} fill="currentColor" />
  </svg>
);
