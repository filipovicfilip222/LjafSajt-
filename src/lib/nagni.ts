import type { PointerEvent } from "react";

/** Naginjanje za mišem: --rx/--ry su uglovi, --sx/--sy mesto odsjaja. */
export const nagni = (e: PointerEvent<HTMLElement>) => {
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

export const vrati = (e: PointerEvent<HTMLElement>) => {
  e.currentTarget.style.setProperty("--ry", "0deg");
  e.currentTarget.style.setProperty("--rx", "0deg");
};
