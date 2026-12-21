"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "./icons";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z" },
  { href: "/leads", label: "Leads", icon: "M4 6h16M4 12h16M4 18h16" },
  { href: "/follow-ups", label: "Follow-Ups", icon: "M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" },
  { href: "/team", label: "Team", icon: "M17 20h5v-2a3 3 0 0 0-5.36-1.86M17 20H7m10 0v-2c0-.66-.13-1.28-.36-1.86M7 20H2v-2a3 3 0 0 1 5.36-1.86M7 20v-2c0-.66.13-1.28.36-1.86m0 0a5 5 0 0 1 9.28 0M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
  { href: "/settings", label: "Settings", icon: "M10.3 4.3c.4-1.7 2.9-1.7 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1.1-2.6c-1.7-.4-1.7-2.9 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 0 0 2.5-1.1zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0">
      <path d={d} />
    </svg>
  );
}

export default function Sidebar({ name, role }: { name: string; role: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => {
        const active = path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} prefetch={true} onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
              active ? "bg-brand/12 font-medium text-brand-light shadow-[inset_3px_0_0_var(--color-brand)]" : "text-zinc-400 hover:bg-char hover:text-white"}`}>
            <Icon d={n.icon} />{n.label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-line pt-4">
      <div className="mb-3 flex items-center gap-3 px-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold uppercase text-[#ffffff]">
          {name.slice(0, 2)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="text-xs uppercase tracking-wider text-mute">{role === "admin" ? "Admin" : "BDE"}</p>
        </div>
      </div>
      <form action="/api/auth/signout" method="post">
        <button className="btn-ghost w-full">Sign out</button>
      </form>
    </div>
  );

  const brand = (
    <div className="flex items-center gap-2.5 px-1">
      <LogoMark />
      <div className="leading-tight">
        <p className="text-[15px] font-extrabold tracking-wider">K-MEDIA</p>
        <p className="text-[11px] uppercase tracking-[0.14em] text-brand-light">Lead Tracker</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ink/90 px-4 py-3 backdrop-blur lg:hidden">
        {brand}
        <button aria-label="Open menu" className="btn-ghost px-2.5" onClick={() => setOpen(true)}>
          <Icon d="M4 6h16M4 12h16M4 18h16" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col justify-between border-r border-line bg-coal p-4">
            <div className="space-y-6">{brand}{nav}</div>
            {footer}
          </aside>
        </div>
      )}
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between border-r border-line bg-coal p-4 lg:flex">
        <div className="space-y-8">{brand}{nav}</div>
        {footer}
      </aside>
    </>
  );
}
