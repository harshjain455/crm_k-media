"use client";

import { useEffect } from "react";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Lightweight dashboard motion: RAF-throttled 3D hover tilt, fast count-up and conversion ring sweep. */
export default function DashboardFx() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Conversion ring sweep
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelectorAll<SVGCircleElement>("[data-ring-off]").forEach((c) => {
        c.style.strokeDashoffset = c.dataset.ringOff!;
      });
    }));
    if (reduced) return;

    // Fast count-up numbers (650ms instead of 1100ms for snappy feel)
    const frames: number[] = [];
    document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
      const to = Number(el.dataset.count);
      if (!to) {
        el.textContent = el.dataset.fmt === "inr" ? inr.format(0) : "0";
        return;
      }
      const money = el.dataset.fmt === "inr";
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 650);
        const v = Math.round(to * (1 - Math.pow(1 - k, 3)));
        el.textContent = money ? inr.format(v) : String(v);
        if (k < 1) frames.push(requestAnimationFrame(step));
      };
      frames.push(requestAnimationFrame(step));
    });

    // RAF-throttled 3D tilt (zero layout thrash)
    let active: HTMLElement | null = null;
    let rafId = 0;
    let pending: { card: HTMLElement; x: number; y: number } | null = null;

    const reset = (el: HTMLElement) => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };

    const flush = () => {
      rafId = 0;
      if (!pending) return;
      const { card, x, y } = pending;
      pending = null;
      card.style.setProperty("--ry", `${((x - 0.5) * 8).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
      card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const card = (e.target as HTMLElement).closest?.(".tilt") as HTMLElement | null;
      if (active && active !== card) reset(active);
      active = card;
      if (!card) return;
      const r = card.getBoundingClientRect();
      pending = {
        card,
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
      };
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const onLeave = () => {
      if (active) reset(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (rafId) cancelAnimationFrame(rafId);
      frames.forEach(cancelAnimationFrame);
    };
  }, []);
  return null;
}
