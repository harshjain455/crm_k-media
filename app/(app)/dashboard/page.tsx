import Link from "next/link";
import AssignUnassignedButton from "@/components/assign-unassigned-button";
import DashboardFx from "@/components/dashboard-fx";
import Icon, { type IconName } from "@/components/icons";
import { getSession } from "@/lib/session";
import { CLOSED_STATUSES, STATUSES, STATUS_MAP, TIMEZONE } from "@/lib/constants";
import { formatDateTime, formatINR } from "@/lib/format";
import type { BdePerformance, DashboardStats, LeadStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "0.0%");
const PALETTE = ["#e11d2e", "#f4f4f5", "#ff5a66", "#a1a1aa", "#be123c", "#d4d4d8"];
const STATUS_HEX: Record<LeadStatus, string> = {
  new: "#38bdf8", contacted: "#818cf8", interested: "#2dd4bf", not_interested: "#a1a1aa", follow_up: "#fbbf24",
  meeting: "#a78bfa", proposal: "#e879f9", negotiation: "#fb923c", converted: "#34d399", lost: "#fb7185",
};

export default async function DashboardPage() {
  const { supabase, profile, isAdmin } = await getSession();

  const [{ data: statsRaw }, { data: perfRaw }, { data: upcoming }] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase.rpc("bde_performance"),
    supabase.from("leads").select("id, customer_name, follow_up_at, status")
      .not("follow_up_at", "is", null).not("status", "in", `(${CLOSED_STATUSES.join(",")})`)
      .order("follow_up_at", { ascending: true }).limit(5),
  ]);
  const s = (statsRaw ?? {}) as DashboardStats;
  const total = Number(s.total ?? 0), converted = Number(s.converted ?? 0), value = Number(s.converted_value ?? 0);
  let perf = ((perfRaw ?? []) as BdePerformance[]).map((p) => ({
    ...p, assigned: Number(p.assigned), contacted: Number(p.contacted), converted: Number(p.converted), revenue: Number(p.revenue),
  }));
  if (!isAdmin) perf = perf.filter((p) => p.bde_id === profile.id);
  perf.sort((a, b) => b.revenue - a.revenue || b.converted - a.converted);
  const maxRevenue = Math.max(1, ...perf.map((p) => p.revenue));
  const byStatus = s.by_status ?? {};
  const sources = s.by_source ?? [];
  const daily = s.daily ?? [];
  const maxDay = Math.max(1, ...daily.map((d) => d.n));
  const thisWeek = daily.slice(7).reduce((a, d) => a + d.n, 0);
  const lastWeek = daily.slice(0, 7).reduce((a, d) => a + d.n, 0);
  const rate = total ? converted / total : 0;
  const C = 2 * Math.PI * 34;
  const avgDeal = converted ? value / converted : 0;
  const now = Date.now();

  const hour = Number(new Intl.DateTimeFormat("en-IN", { timeZone: TIMEZONE, hour: "numeric", hour12: false }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-IN", { timeZone: TIMEZONE, weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const cards: { label: string; value: number | string; count?: number; hint: string; icon: IconName; color: string; href?: string; alert?: boolean }[] = [
    { label: "Total Leads", value: total, count: total, hint: isAdmin ? "All time, whole team" : "Assigned to you", icon: "users", color: "#e11d2e", href: "/leads" },
    { label: "Today's Leads", value: s.today ?? 0, count: Number(s.today ?? 0), hint: "Since midnight IST", icon: "calendar", color: "#ff5a66" },
    { label: "New Leads", value: s.new ?? 0, count: Number(s.new ?? 0), hint: "Awaiting first contact", icon: "sparkles", color: "#38bdf8", href: "/leads?status=new" },
    { label: "Pending Follow-Ups", value: s.pending_followups ?? 0, count: Number(s.pending_followups ?? 0),
      hint: s.overdue_followups ? `${s.overdue_followups} overdue` : "None overdue", icon: "clock", color: "#fbbf24", href: "/follow-ups", alert: !!s.overdue_followups },
    { label: "Interested", value: s.interested ?? 0, count: Number(s.interested ?? 0), hint: "Warm prospects", icon: "flame", color: "#2dd4bf", href: "/leads?status=interested" },
    { label: "Converted", value: converted, count: converted, hint: "Deals won", icon: "trophy", color: "#34d399", href: "/leads?status=converted" },
    { label: "Lost", value: s.lost ?? 0, count: Number(s.lost ?? 0), hint: "Closed lost", icon: "xCircle", color: "#a1a1aa", href: "/leads?status=lost" },
    { label: "Open Pipeline", value: formatINR(Number(s.open_pipeline ?? 0)), hint: `${s.open_count ?? 0} open leads · est. budget`, icon: "target", color: "#e11d2e" },
  ];

  let d = 0;
  const delay = () => ({ ["--d" as string]: `${(d++ * 0.05).toFixed(2)}s` }) as React.CSSProperties;

  return (
    <>
      <DashboardFx />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
            <i className="blink h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{greeting}, {profile.full_name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-mute">{today} · {isAdmin ? "Team overview" : "Your leads"}</p>
        </div>
        <Link href="/leads" className="btn-primary">Open leads sheet</Link>
      </div>

      {isAdmin && (s.unassigned ?? 0) > 0 && (
        <div className="rise mb-5 flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-sm text-amber-200">
            <Icon name="bell" className="h-5 w-5 shrink-0" />
            <span><b>{s.unassigned} unassigned lead{s.unassigned === 1 ? "" : "s"}</b> waiting. They arrived when no BDE was available.{" "}
              <Link href="/leads?bde=unassigned" className="underline underline-offset-2">View</Link></span>
          </p>
          <AssignUnassignedButton count={s.unassigned} />
        </div>
      )}

      {isAdmin && (total === 0 || !perf.some((p) => p.is_active)) && (
        <section className="rise mb-4 rounded-xl border border-brand/35 bg-[linear-gradient(160deg,#2b0a0e,#101012_70%)] p-5">
          <h2 className="text-base font-semibold">Get started</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {[
              { n: 1, done: perf.some((p) => p.is_active), title: "Add your BDEs", text: "Team → Add team member. Leads are shared among them automatically.", href: "/team" },
              { n: 2, done: total > 0 || Boolean((process.env.GREEN_API_INSTANCE_ID && process.env.GREEN_API_TOKEN) || process.env.WHATSAPP_PHONE_NUMBER_ID), title: "Connect WhatsApp", text: "QR (Green-API) or Meta webhook active. Every new chat becomes a lead automatically.", href: "/settings" },
              { n: 3, done: total > 0, title: "Capture your first lead", text: "Send a WhatsApp message to your business number, or add a lead by hand.", href: "/leads" },
            ].map((st) => (
              <Link key={st.n} href={st.href} className="flex gap-3 rounded-lg border border-line bg-black/40 p-3.5 transition hover:border-brand/60">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${st.done ? "bg-emerald-500" : "bg-brand"}`}>{st.done ? "✓" : st.n}</span>
                <span><b className="block text-sm">{st.title}</b><span className="text-sm text-mute">{st.text}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Hero: revenue + trend */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <section style={delay()} className="card tilt rise float-card flex flex-col justify-between gap-5 border-brand/25 bg-[linear-gradient(160deg,#2b0a0e_0%,#101012_60%)] p-5 sm:p-6">
          <div className="glow" />
          <p className="pop flex items-center gap-2.5 text-sm font-medium text-[#f6c6ca]">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[linear-gradient(150deg,#ff5a66,#e11d2e)] text-white shadow-[0_8px_18px_-6px_#e11d2e]"><Icon name="rupee" /></span>
            Converted deal value
          </p>
          <p className="pop text-4xl font-bold leading-none tracking-tight text-brand-light tabular-nums sm:text-[42px]" data-count={value} data-fmt="inr">
            {formatINR(value)}
          </p>
          <div className="pop flex items-center gap-4">
            <svg viewBox="0 0 84 84" className="h-[84px] w-[84px] shrink-0" role="img" aria-label={`Conversion rate ${pct(converted, total)}`}>
              <defs><linearGradient id="ring"><stop offset="0" stopColor="#ff5a66" /><stop offset="1" stopColor="#8f0f1a" /></linearGradient></defs>
              <circle cx="42" cy="42" r="34" fill="none" stroke="#27272a" strokeWidth="8" />
              <circle className="ring-arc" cx="42" cy="42" r="34" fill="none" stroke="url(#ring)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C} data-ring-off={C * (1 - rate)} transform="rotate(-90 42 42)" />
              <text x="42" y="47" textAnchor="middle" className="fill-white text-[17px] font-semibold">{Math.round(rate * 100)}%</text>
            </svg>
            <div className="grid flex-1 grid-cols-2 gap-2.5">
              {[["Conversion rate", pct(converted, total)], ["Avg deal size", formatINR(Math.round(avgDeal))],
                ["Deals won", String(converted)], ["Won vs lost", `${converted}:${s.lost ?? 0}`]].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-line bg-ink/50 px-3 py-2">
                  <p className="text-[11px] text-mute">{k}</p>
                  <p className="text-lg font-semibold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={delay()} className="card tilt rise p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="chart" className="h-4 w-4 text-brand" />Leads, last 14 days</h2>
            <span className="text-xs text-mute">{thisWeek} this week · {lastWeek} the week before</span>
          </div>
          <div className="grid h-[170px] grid-cols-14 items-end gap-1.5" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
            {daily.map((day, i) => (
              <div key={day.d} className="flex h-full flex-col items-center justify-end gap-1.5" title={`${day.n} lead(s)`}>
                <span className="text-[10px] text-zinc-300">{day.n || ""}</span>
                <i className={`bar-grow block w-full max-w-7 rounded-t-[5px] rounded-b-[2px] ${day.n ? "bg-[linear-gradient(180deg,#ff5a66,#8f0f1a)]" : "bg-char"}`}
                  style={{ height: day.n ? `${Math.max(6, (day.n / maxDay) * 100)}%` : 3, ["--d" as string]: `${(i * 0.04).toFixed(2)}s` }} />
                <span className={`text-[10px] text-mute ${i % 2 ? "" : "max-sm:invisible"}`}>{Number(day.d.slice(8))}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* KPI cards */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => {
          const inner = (
            <>
              <span className="chip3d pop h-10 w-10 rounded-[11px]" style={{ ["--c" as string]: c.color }}><Icon name={c.icon} className="h-5 w-5" /></span>
              <div className="pop min-w-0">
                <p className="text-xs font-medium text-mute">{c.label}</p>
                <p className="truncate text-xl font-semibold tracking-tight tabular-nums sm:text-2xl" data-count={c.count}>{c.value}</p>
                <p className={`truncate text-xs ${c.alert ? "text-rose-400" : "text-mute"}`}>{c.hint}</p>
              </div>
            </>
          );
          const cls = "card tilt rise flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4";
          return c.href
            ? <Link key={c.label} href={c.href} style={delay()} className={`${cls} hover:border-zinc-600`}>{inner}</Link>
            : <div key={c.label} style={delay()} className={cls}>{inner}</div>;
        })}
      </div>

      {/* Leaderboard, sources, follow-ups */}
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
        <section style={delay()} className="card rise lg:col-span-2 xl:col-span-1">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="medal" className="h-4 w-4 text-brand" />BDE leaderboard</h2>
            <span className="text-xs text-mute">Ranked by revenue</span>
          </header>
          <div className="px-4 py-1">
            {perf.length === 0 && <p className="py-6 text-center text-sm text-mute">No BDEs yet. Add them in Team.</p>}
            {perf.map((p, i) => (
              <div key={p.bde_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-line/60 py-3 last:border-0">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold" style={{ background: PALETTE[i % PALETTE.length], color: i % 2 ? "#111" : "#fff" }}>
                  {p.full_name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                  <span className={`absolute -bottom-px -right-px h-3 w-3 rounded-full border-2 border-coal ${!p.is_active ? "bg-zinc-600" : p.is_available ? "bg-emerald-400" : "bg-amber-400"}`} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {i === 0 && p.revenue > 0 && <Icon name="trophy" className="mr-1 inline h-3.5 w-3.5 text-brand" />}
                    {isAdmin ? <Link href={`/leads?bde=${p.bde_id}`} className="hover:underline">{p.full_name}</Link> : p.full_name}
                    {!p.is_active && <span className="ml-1 text-xs text-mute">(removed)</span>}
                  </p>
                  <p className="truncate text-xs text-mute">{p.assigned} assigned · {p.contacted} contacted · {p.converted} won · {pct(p.converted, p.assigned)}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-char">
                    <i className="bar-fill block h-full rounded-full bg-[linear-gradient(90deg,#8f0f1a,#ff5a66)]" style={{ width: `${(p.revenue / maxRevenue) * 100}%` }} />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatINR(p.revenue)}</p>
                  <p className="text-xs text-mute">revenue</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={delay()} className="card rise">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="radar" className="h-4 w-4 text-brand" />Lead sources</h2>
            <span className="text-xs text-mute">{total} total</span>
          </header>
          <ul className="space-y-3 p-4">
            {sources.length === 0 && <li className="py-4 text-center text-sm text-mute">No leads yet</li>}
            {sources.map((src, i) => (
              <li key={src.source}>
                <div className="mb-1 flex justify-between text-sm text-zinc-300"><span>{src.source}</span><span className="text-mute">{src.n} · {pct(src.n, total)}</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-char">
                  <i className="bar-fill block h-full rounded-full" style={{ width: `${(src.n / Math.max(1, total)) * 100}%`, background: PALETTE[i % PALETTE.length] }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section style={delay()} className="card rise">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="clock" className="h-4 w-4 text-brand" />Next follow-ups</h2>
            <span className={`text-xs ${s.overdue_followups ? "text-rose-400" : "text-mute"}`}>{s.overdue_followups ? `${s.overdue_followups} overdue` : "All on track"}</span>
          </header>
          <ul className="px-4 py-1">
            {(upcoming ?? []).length === 0 && <li className="py-6 text-center text-sm text-mute">No follow-ups scheduled</li>}
            {(upcoming ?? []).map((l) => {
              const overdue = new Date(l.follow_up_at!).getTime() < now;
              const st = STATUS_MAP[l.status as LeadStatus];
              return (
                <li key={l.id} className="border-b border-line/60 last:border-0">
                  <Link href="/follow-ups?followups=all" className="flex items-center gap-3 py-2.5">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${overdue ? "bg-rose-500/15 text-rose-400" : "bg-char text-brand"}`}><Icon name="bell" className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{l.customer_name}</p>
                      <p className={`truncate text-xs ${overdue ? "font-medium text-rose-400" : "text-mute"}`}>{overdue ? "Overdue · " : ""}{formatDateTime(l.follow_up_at)}</p>
                    </div>
                    <span className="shrink-0 text-[11px]" style={{ color: STATUS_HEX[l.status as LeadStatus] }}>{st?.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Pipeline strip */}
      <section style={delay()} className="card rise mt-4 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="target" className="h-4 w-4 text-brand" />Pipeline</h2>
          <span className="text-xs text-mute">{total} leads by status</span>
        </div>
        <div className="mb-3 flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-char">
          {STATUSES.map((st) => {
            const n = byStatus[st.value] ?? 0;
            return n ? <i key={st.value} title={`${st.label}: ${n}`} className="bar-fill block h-full" style={{ flex: n, background: STATUS_HEX[st.value] }} /> : null;
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-300">
          {STATUSES.map((st) => (
            <Link key={st.value} href={`/leads?status=${st.value}`} className="flex items-center gap-1.5 whitespace-nowrap hover:text-white">
              <span className={`h-2 w-2 rounded-full ${st.dot}`} />{st.label} <b>{byStatus[st.value] ?? 0}</b>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
