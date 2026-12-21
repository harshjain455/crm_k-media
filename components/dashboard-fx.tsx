"use client";

import { useEffect } from "react";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Adds the dashboard's motion: 3D tilt on hover, counting-up numbers and the conversion ring sweep. */
export default function DashboardFx() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Conversion ring
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelectorAll<SVGCircleElement>("[data-ring-off]").forEach((c) => {
        c.style.strokeDashoffset = c.dataset.ringOff!;
      });
    }));
    if (reduced) return;

    // Count-up numbers
    const frames: number[] = [];
    document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
      const to = Number(el.dataset.count);
      const money = el.dataset.fmt === "inr";
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1100);
        const v = Math.round(to * (1 - Math.pow(1 - k, 3)));
        el.textContent = money ? inr.format(v) : String(v);
        if (k < 1) frames.push(requestAnimationFrame(step));
      };
      frames.push(requestAnimationFrame(step));
    });

    // 3D tilt
    let active: HTMLElement | null = null;
    const reset = (el: HTMLElement) => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
    const onMove = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest?.(".tilt") as HTMLElement | null;
      if (active && active !== card) reset(active);
      active = card;
      if (!card || e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${((0.5 - y) * 8).toFixed(2)}deg`);
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
    };
    document.addEventListener("pointermove", onMove);
    return () => { document.removeEventListener("pointermove", onMove); frames.forEach(cancelAnimationFrame); };
  }, []);
  return null;
}
