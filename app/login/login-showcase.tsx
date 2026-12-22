"use client";

import { useEffect, useRef, useState } from "react";

const CHANNELS = [
  { name: "WhatsApp Leads", value: "Live Sync", dot: "bg-emerald-400" },
  { name: "Meta & IG Ads", value: "Auto-Tag", dot: "bg-brand-light" },
  { name: "Smart Routing", value: "Fair Split", dot: "bg-sky-400" },
] as const;

const METRIC_CYCLES = [
  { label: "+38.4% velocity", badge: "24/7 Auto", live: "Auto-assigned to BDE", sub: "Zero duplicate leads · Realtime" },
  { label: "1.2s response", badge: "QR Live", live: "New WhatsApp Lead", sub: "Captured & tagged automatically" },
  { label: "100% fair split", badge: "Balanced", live: "Smart Rotation Active", sub: "Balanced across active BDEs" },
] as const;

export default function LoginShowcase() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCycle((prev) => (prev + 1) % METRIC_CYCLES.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      ry: (x - 0.5) * 16,
      rx: (0.5 - y) * 14,
      mx: x * 100,
      my: y * 100,
    });
  }

  function onPointerLeave() {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50 });
  }

  const current = METRIC_CYCLES[cycle];

  return (
    <div
      ref={stageRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative z-10 my-auto flex items-center justify-center py-10"
      style={{ perspective: "1200px" }}
    >
      <div
        className="relative mx-auto w-full max-w-[520px] transition-transform duration-300 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        }}
      >
        {/* Outer floating depth aura */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-6 rounded-[36px] bg-gradient-to-br from-brand/30 via-transparent to-zinc-700/20 blur-2xl"
          style={{ transform: "translateZ(-28px)" }}
        />

        {/* Subtle 3D tilted wireframe backplate */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-2 rounded-[30px] border border-brand/20 bg-brand/[0.03]"
          style={{ transform: "translateZ(-14px) rotate(-1.5deg)" }}
        />

        {/* Main 3D Glassmorphic Growth Card */}
        <div
          className="relative overflow-hidden rounded-3xl border border-white/12 bg-zinc-950/80 p-6 shadow-[0_38px_90px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Mouse-tracking spotlight sheen */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300"
            style={{
              background: `radial-gradient(380px circle at ${tilt.mx}% ${tilt.my}%, rgba(255,90,102,0.16), transparent 55%)`,
            }}
          />

          {/* Periodic light sweep */}
          <div
            aria-hidden
            className="card-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
          />

          <div
            className="relative flex items-start justify-between"
            style={{ transform: "translateZ(26px)" }}
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                Agency Growth Engine
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                Campaigns <span className="text-brand-light">&rarr;</span> Leads{" "}
                <span className="text-brand-light">&rarr;</span> Deals
              </h2>
            </div>
            <span className="rounded-lg border border-brand/35 bg-brand/15 px-2.5 py-1 text-xs font-semibold text-brand-light shadow-[0_0_20px_-6px_rgba(225,29,46,0.7)] transition-all duration-300">
              {current.badge}
            </span>
          </div>

          {/* Animated SVG Growth Curve */}
          <div
            className="relative mt-5 rounded-2xl border border-white/[0.07] bg-black/55 p-4"
            style={{ transform: "translateZ(22px)" }}
          >
            <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
              <span>Social Campaign Conversion Flow</span>
              <span
                key={current.label}
                className="font-semibold text-emerald-400 transition-opacity duration-300"
              >
                {current.label}
              </span>
            </div>
            <svg
              viewBox="0 0 420 120"
              className="h-28 w-full overflow-visible"
              fill="none"
              aria-hidden
            >
              <defs>
                <linearGradient id="kmediaArea3d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="kmediaLine3d" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#ff5a66" />
                  <stop offset="50%" stopColor="#e11d2e" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>
                <filter id="glowPoint" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <line x1="0" y1="30" x2="420" y2="30" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
              <line x1="0" y1="65" x2="420" y2="65" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
              <line x1="0" y1="100" x2="420" y2="100" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />

              <path
                d="M0 98 C55 92, 80 72, 130 74 C180 76, 205 42, 258 46 C312 50, 345 18, 420 12 L420 118 L0 118 Z"
                fill="url(#kmediaArea3d)"
              />
              <path
                id="kmediaCurvePath"
                className="line-draw"
                d="M0 98 C55 92, 80 72, 130 74 C180 76, 205 42, 258 46 C312 50, 345 18, 420 12"
                stroke="url(#kmediaLine3d)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Travelling glowing pulse dot */}
              <circle r="4.5" fill="#ffffff" filter="url(#glowPoint)">
                <animateMotion
                  dur="4.2s"
                  repeatCount="indefinite"
                  path="M0 98 C55 92, 80 72, 130 74 C180 76, 205 42, 258 46 C312 50, 345 18, 420 12"
                />
              </circle>

              {/* Milestone nodes */}
              <circle cx="130" cy="74" r="4" fill="#ff5a66" />
              <circle cx="258" cy="46" r="4.5" fill="#e11d2e" />
              <circle cx="420" cy="12" r="5" fill="#ffffff" filter="url(#glowPoint)" />
              <circle cx="420" cy="12" r="11" fill="#ffffff" opacity="0.22" className="animate-ping" />
            </svg>
          </div>

          {/* Channel Pills */}
          <div
            className="relative mt-4 grid grid-cols-3 gap-2.5"
            style={{ transform: "translateZ(20px)" }}
          >
            {CHANNELS.map((ch) => (
              <div
                key={ch.name}
                className="rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 py-2.5 transition duration-200 hover:border-brand/40 hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${ch.dot}`} />
                  <span className="truncate text-[10px] font-medium text-zinc-400">
                    {ch.name}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-white">{ch.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Floating 3D Satellite Card — Top Left */}
        <div
          className="float-3d-b absolute -left-8 -top-6 hidden items-center gap-2.5 rounded-2xl border border-white/12 bg-coal/95 px-3.5 py-2 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:flex"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72" />
            </svg>
          </span>
          <div>
            <p className="text-[11px] font-semibold text-white">WhatsApp QR Linked</p>
            <p className="text-[10px] text-emerald-400">Instant webhook active</p>
          </div>
        </div>

        {/* Floating 3D Satellite Card — Bottom Right */}
        <div
          className="float-3d-a absolute -bottom-6 -right-5 hidden items-center gap-3 rounded-2xl border border-white/12 bg-coal/95 px-4 py-2.5 shadow-[0_24px_60px_-14px_rgba(225,29,46,0.35)] backdrop-blur-xl sm:flex"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/15 text-brand-light">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div key={current.live}>
            <p className="text-[11px] font-semibold text-white">{current.live}</p>
            <p className="text-[10px] text-zinc-400">{current.sub}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
