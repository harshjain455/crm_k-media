"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z" },
  { href: "/leads", label: "Leads", icon: "M4 6h16M4 12h16M4 18h16" },
  { href: "/follow-ups", label: "Follow-Ups", icon: "M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" },
  { href: "/team", label: "Team", icon: "M17 20h5v-2a3 3 0 0 0-5.36-1.86M17 20H7m10 0v-2c0-.66-.13-1.28-.36-1.86M7 20H2v-2a3 3 0 0 1 5.36-1.86M7 20v-2c0-.66.13-1.28.36-1.86m0 0a5 5 0 0 1 9.28 0M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
  { href: "/settings", label: "Settings", icon: "M10.3 4.3c.4-1.7 2.9-1.7 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1.1-2.6c-1.7-.4-1.7-2.9 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 0 0 2.5-1.1zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
];

function Icon({ d, active }: { d: string; active?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 ${active ? "text-brand-light scale-105" : "group-hover:translate-x-0.5"}`}
    >
      <path d={d} />
    </svg>
  );
}

export default function Sidebar({ name, role, avatarUrl }: { name: string; role: string; avatarUrl?: string | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-1.5">
      {NAV.map((n) => {
        const active = path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            prefetch={false}
            onClick={() => setOpen(false)}
            className={`group relative flex items-center gap-3 overflow-hidden rounded-xl px-3.5 py-2.5 text-sm transition-all duration-200 ${
              active
                ? "border border-brand/35 bg-[linear-gradient(90deg,rgba(225,29,46,0.22)_0%,rgba(225,29,46,0.06)_100%)] font-semibold text-white shadow-[0_6px_20px_-10px_rgba(225,29,46,0.85)]"
                : "border border-transparent text-zinc-400 hover:border-zinc-800 hover:bg-zinc-900/70 hover:text-white"
            }`}
          >
            {active && (
              <span
                aria-hidden
                className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand shadow-[0_0_12px_rgba(225,29,46,0.9)]"
              />
            )}
            <Icon d={n.icon} active={active} />
            <span>{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-zinc-800/80 pt-4">
      <div className="mb-3 flex items-center gap-3 rounded-xl border border-zinc-800/70 bg-zinc-900/50 px-3 py-2.5">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name}
            className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-brand/35"
          />
        ) : (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-light to-brand text-xs font-bold uppercase text-white ring-2 ring-brand/30">
            {name.slice(0, 2)}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{name}</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-light">
            {role === "admin" ? "Admin" : "BDE"}
          </p>
        </div>
      </div>
      <form action="/api/auth/signout" method="post">
        <button className="btn-ghost w-full rounded-xl border-zinc-800 text-xs font-medium hover:border-brand/40 hover:bg-brand/10 hover:text-brand-light">
          Sign out
        </button>
      </form>
    </div>
  );

  const brand = (
    <Link href="/dashboard" prefetch={false} className="group flex items-center px-1 py-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/kmedia-logo.png"
        alt="Kmedia"
        className="h-9 w-auto object-contain transition-transform duration-150 group-hover:scale-[1.03]"
      />
    </Link>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800/80 bg-[#08080b]/95 px-4 py-3 lg:hidden">
        {brand}
        <button aria-label="Open menu" className="btn-ghost rounded-lg px-2.5" onClick={() => setOpen(true)}>
          <Icon d="M4 6h16M4 12h16M4 18h16" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/75" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col justify-between border-r border-zinc-800/80 bg-[linear-gradient(180deg,#0e0e13_0%,#08080a_100%)] p-4">
            <div className="space-y-6">{brand}{nav}</div>
            {footer}
          </aside>
        </div>
      )}
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between border-r border-zinc-800/80 bg-[linear-gradient(180deg,#0e0e13_0%,#08080a_100%)] p-4 lg:flex">
        {/* Subtle top crimson studio glow inside sidebar */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-32"
          style={{
            background: "radial-gradient(ellipse at 25% 0%, rgba(225,29,46,0.18), transparent 72%)",
          }}
        />
        <div className="relative z-10 space-y-8">
          <div className="border-b border-zinc-800/70 pb-5">{brand}</div>
          {nav}
        </div>
        <div className="relative z-10">{footer}</div>
      </aside>
    </>
  );
}
