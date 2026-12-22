"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { applyLeadFilters, filtersFromParams, filtersToParams, type LeadFilters } from "@/lib/filters";
import { CLOSED_STATUSES, STATUSES } from "@/lib/constants";
import {
  formatDateTime, formatINR, formatPhone, fromISTInput, leadCode, toISTInput, whatsappLink,
} from "@/lib/format";
import type { Lead, LeadStatus } from "@/lib/types";
import StatusSelect from "./status-select";
import AddLeadDialog from "./add-lead-dialog";
import { deleteLeadAction, reassignLeadAction } from "@/app/actions";

const PAGE_SIZE = 50;
type Bde = { id: string; full_name: string; is_active: boolean };

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.2-.8 1-.9 1.1-.3.2-.6.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.5 13.5 0 0 0 5.2 4.6c1.9.8 2.7.9 3.6.7a3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.2-.3-.2-.6-.4zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 1 1 8.3 4.6zm0-21.6A11.8 11.8 0 0 0 1.9 17.9L.2 24l6.3-1.6A11.8 11.8 0 1 0 12 .2z" />
    </svg>
  );
}

export default function LeadsTable({ userId, isAdmin, bdes, services, mode = "all", initialRows, initialCount }: {
  userId: string; isAdmin: boolean; bdes: Bde[]; services: string[]; mode?: "all" | "followups";
  initialRows?: Lead[]; initialCount?: number;
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = useMemo<LeadFilters>(() => {
    const f = filtersFromParams(new URLSearchParams(params.toString()));
    if (mode === "followups" && !f.followups) f.followups = "all";
    return f;
  }, [params, mode]);
  const page = Math.max(1, Number(params.get("page") || 1));

  const hasInitial = initialRows !== undefined;
  const [rows, setRows] = useState<Lead[]>(initialRows ?? []);
  const [count, setCount] = useState(initialCount ?? 0);
  const [loading, setLoading] = useState(!hasInitial);
  const skipFirstFetchRef = useRef(hasInitial && params.toString() === "");
  const [flash, setFlash] = useState<{ text: string; error?: boolean }>();
  const [showAdd, setShowAdd] = useState(false);
  const [detail, setDetail] = useState<Lead | null>(null);
  const [search, setSearch] = useState(filters.q ?? "");
  const bdeName = useMemo(() => new Map(bdes.map((b) => [b.id, b.full_name])), [bdes]);

  const say = useCallback((text: string, error = false) => {
    setFlash({ text, error });
    setTimeout(() => setFlash(undefined), 4000);
  }, []);

  const load = useCallback(async () => {
    let q = applyLeadFilters(supabase.from("leads").select("*", { count: "exact" }), filters);
    q = mode === "followups"
      ? q.order("follow_up_at", { ascending: true, nullsFirst: false }).order("updated_at", { ascending: false })
      : q.order("created_at", { ascending: false });
    const { data, count: c, error } = await q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    if (error) say(error.message, true);
    else { setRows((data ?? []) as Lead[]); setCount(c ?? 0); }
    setLoading(false);
  }, [supabase, filters, page, mode, say]);

  useEffect(() => {
    if (skipFirstFetchRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    load();
  }, [load]);
  useEffect(() => {
    const h = () => load();
    window.addEventListener("leads:changed", h);
    return () => window.removeEventListener("leads:changed", h);
  }, [load]);

  const setFilter = useCallback((patch: Partial<LeadFilters>) => {
    const next = filtersToParams({ ...filters, ...patch });
    if (mode === "followups" && next.get("followups") === "all" && !patch.followups) next.delete("followups");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [filters, pathname, router, mode]);

  // Debounced search
  const searchRef = useRef(filters.q ?? "");
  useEffect(() => {
    if (search === searchRef.current) return;
    const t = setTimeout(() => { searchRef.current = search; setFilter({ q: search || undefined }); }, 350);
    return () => clearTimeout(t);
  }, [search, setFilter]);

  async function save(lead: Lead, patch: Partial<Lead>) {
    setRows((rs) => rs.map((r) => (r.id === lead.id ? { ...r, ...patch } : r)));
    const { data, error } = await supabase.from("leads").update(patch).eq("id", lead.id).select().single();
    if (error) { say(error.message, true); load(); return; }
    setRows((rs) => rs.map((r) => (r.id === lead.id ? (data as Lead) : r)));
    if (detail?.id === lead.id) setDetail(data as Lead);
  }

  async function sendToFollowUp(lead: Lead) {
    const defaultAt = lead.follow_up_at ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await save(lead, { status: "follow_up", follow_up_at: defaultAt });
    say(`${leadCode(lead.lead_no)} sent to Follow-Ups`);
  }

  async function reassign(lead: Lead, bdeId: string) {
    const r = await reassignLeadAction(lead.id, bdeId || null);
    if (r.error) say(r.error, true);
    else { say(`${leadCode(lead.lead_no)} reassigned`); load(); }
  }

  async function remove(lead: Lead) {
    if (!window.confirm(`Delete ${leadCode(lead.lead_no)} (${lead.customer_name})? This cannot be undone.`)) return;
    const r = await deleteLeadAction(lead.id);
    if (r.error) say(r.error, true);
    else { setDetail(null); say("Lead deleted"); load(); }
  }

  const exportHref = `/api/leads/export?${filtersToParams(filters).toString()}`;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const now = Date.now();
  const activeBdes = bdes.filter((b) => b.is_active);

  const th = "whitespace-nowrap px-2 py-2.5 text-left text-[11px] font-medium uppercase tracking-wider text-mute";
  const td = "border-t border-line/70 px-1 py-1 align-middle";

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or KM-ID"
            className="input w-full sm:w-64" />
          {isAdmin && (
            <select className="input w-auto" value={filters.bde ?? ""} onChange={(e) => setFilter({ bde: e.target.value || undefined })}>
              <option value="">All BDEs</option>
              <option value="unassigned">Unassigned</option>
              {bdes.map((b) => <option key={b.id} value={b.id}>{b.full_name}{b.is_active ? "" : " (removed)"}</option>)}
            </select>
          )}
          <select className="input w-auto" value={filters.status ?? ""} onChange={(e) => setFilter({ status: e.target.value || undefined })}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select className="input w-auto" value={filters.service ?? ""} onChange={(e) => setFilter({ service: e.target.value || undefined })}>
            <option value="">All services</option>
            {services.map((s) => <option key={s}>{s}</option>)}
          </select>
          <div className="flex items-center gap-1">
            <input type="date" className="input w-auto" value={filters.from ?? ""} title="From (enquiry date)"
              onChange={(e) => setFilter({ from: e.target.value || undefined })} />
            <span className="text-mute">–</span>
            <input type="date" className="input w-auto" value={filters.to ?? ""} title="To (enquiry date)"
              onChange={(e) => setFilter({ to: e.target.value || undefined })} />
          </div>
          {(filters.q || filters.bde || filters.status || filters.service || filters.from || filters.to) && (
            <button className="text-sm text-mute underline-offset-2 hover:text-white hover:underline"
              onClick={() => { setSearch(""); searchRef.current = ""; router.replace(pathname, { scroll: false }); }}>
              Clear
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {isAdmin && <a href={exportHref} className="btn-ghost">Export CSV</a>}
          <button className="btn-primary" onClick={() => setShowAdd(true)}>+ Add lead</button>
        </div>
      </div>

      {mode === "followups" && (
        <div className="mb-3 flex gap-1 rounded-lg border border-line bg-coal p-1 text-sm sm:w-fit">
          {(["all", "overdue", "today", "upcoming"] as const).map((k) => (
            <button key={k} onClick={() => setFilter({ followups: k })}
              className={`flex-1 rounded-md px-3 py-1.5 capitalize transition sm:flex-none ${
                filters.followups === k ? "bg-brand text-[#ffffff] font-medium" : "text-zinc-400 hover:text-white"}`}>
              {k}
            </button>
          ))}
        </div>
      )}

      {flash && (
        <div className={`mb-3 rounded-md px-3 py-2 text-sm ${flash.error ? "bg-rose-500/10 text-rose-300" : "bg-emerald-500/10 text-emerald-300"}`}>
          {flash.text}
        </div>
      )}

      {/* Spreadsheet */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[2280px] table-fixed border-collapse text-sm">
            <colgroup>
              {[96, 170, 180, 190, 180, 200, 160, 170, 180, 130, 200, 230, 130, 260, 260].map((w, i) => (
                <col key={i} style={{ width: w }} />
              ))}
            </colgroup>
            <thead className="bg-char">
              <tr>
                <th className={`${th} sticky left-0 z-10 bg-char pl-4`}>Lead ID</th>
                <th className={th}>Date &amp; Time</th>
                <th className={th}>Customer Name</th>
                <th className={th}>WhatsApp Number</th>
                <th className={th}>Business Name</th>
                <th className={th}>Service Required</th>
                <th className={th}>Lead Source</th>
                <th className={th}>Assigned BDE</th>
                <th className={th}>Lead Status</th>
                <th className={th}>Est. Budget (₹)</th>
                <th className={th}>Follow-Up Date</th>
                <th className={th}>Last Contacted</th>
                <th className={th}>Deal Value (₹)</th>
                <th className={th}>Remarks</th>
                <th className={`${th} pr-4`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={15} className="px-4 py-12 text-center text-mute">Loading…</td></tr>}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={15} className="px-4 py-12 text-center text-mute">
                  {mode === "followups" ? "No follow-ups here." : "No leads match these filters."}
                </td></tr>
              )}
              {!loading && rows.map((l) => {
                const overdue = !!l.follow_up_at && new Date(l.follow_up_at).getTime() < now && !CLOSED_STATUSES.includes(l.status);
                const k = `${l.id}-${l.updated_at}`;
                return (
                  <tr key={l.id} className={`group hover:bg-white/[0.02] ${overdue ? "bg-rose-500/[0.06]" : ""}`}>
                    <td className={`${td} sticky left-0 z-10 bg-coal pl-4 group-hover:bg-[#171717] ${overdue ? "border-l-2 border-l-rose-500" : ""}`}>
                      <button onClick={() => setDetail(l)} className="whitespace-nowrap font-mono text-xs text-zinc-300 hover:text-white hover:underline">
                        {leadCode(l.lead_no)}
                      </button>
                    </td>
                    <td className={`${td} whitespace-nowrap px-2 text-xs text-zinc-400`}>{formatDateTime(l.created_at)}</td>
                    <td className={`${td}`}>
                      <input key={k} defaultValue={l.customer_name} className="cell-input font-medium"
                        onBlur={(e) => e.target.value.trim() !== l.customer_name && save(l, { customer_name: e.target.value.trim() })} />
                    </td>
                    <td className={`${td} whitespace-nowrap px-2`}>
                      <a href={whatsappLink(l.phone)} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-emerald-400">
                        <span className="text-emerald-500"><WhatsAppIcon /></span>{formatPhone(l.phone)}
                      </a>
                    </td>
                    <td className={`${td}`}>
                      <input key={k} defaultValue={l.business_name ?? ""} placeholder="—" className="cell-input"
                        onBlur={(e) => (e.target.value.trim() || null) !== l.business_name && save(l, { business_name: e.target.value.trim() || null })} />
                    </td>
                    <td className={`${td}`}>
                      <select
                        value={l.service_required ?? ""}
                        className="cell-input cursor-pointer"
                        onChange={(e) => {
                          if (e.target.value === "__custom__") {
                            const v = window.prompt("Type custom service required:", l.service_required ?? "");
                            if (v !== null && v.trim()) save(l, { service_required: v.trim() });
                            return;
                          }
                          save(l, { service_required: e.target.value || null });
                        }}
                      >
                        <option value="">—</option>
                        {services.map((s) => <option key={s}>{s}</option>)}
                        {l.service_required && !services.includes(l.service_required) && <option>{l.service_required}</option>}
                        <option value="__custom__">+ Type custom…</option>
                      </select>
                    </td>
                    <td className={`${td} px-2`}>
                      <p className="truncate text-zinc-200">{l.lead_source}</p>
                      {l.campaign && <p className="truncate text-xs text-mute" title={l.campaign}>{l.campaign}</p>}
                    </td>
                    <td className={`${td}`}>
                      {isAdmin ? (
                        <select value={l.assigned_bde_id ?? ""} onChange={(e) => reassign(l, e.target.value)}
                          className={`cell-input cursor-pointer ${l.assigned_bde_id ? "" : "text-amber-300"}`}>
                          <option value="">Unassigned</option>
                          {activeBdes.map((b) => <option key={b.id} value={b.id}>{b.full_name}</option>)}
                          {l.assigned_bde_id && !activeBdes.some((b) => b.id === l.assigned_bde_id) && (
                            <option value={l.assigned_bde_id}>{bdeName.get(l.assigned_bde_id) ?? "Former BDE"} (removed)</option>
                          )}
                        </select>
                      ) : (
                        <span className="px-2">{l.assigned_bde_id === userId ? "You" : bdeName.get(l.assigned_bde_id ?? "") ?? "—"}</span>
                      )}
                    </td>
                    <td className={`${td} px-2`}>
                      <StatusSelect
                        value={l.status}
                        onChange={(v: LeadStatus) => {
                          if (v === "follow_up" && !l.follow_up_at) {
                            const defaultAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
                            save(l, { status: v, follow_up_at: defaultAt });
                            say(`${leadCode(l.lead_no)} sent to Follow-Ups (date set to tomorrow — edit anytime)`);
                          } else {
                            save(l, { status: v });
                          }
                        }}
                      />
                    </td>
                    <td className={`${td}`}>
                      <input key={k} type="number" min={0} step="any" defaultValue={l.estimated_budget ?? ""} placeholder="—"
                        className="cell-input tabular-nums"
                        onBlur={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); if (v !== (l.estimated_budget == null ? null : Number(l.estimated_budget))) save(l, { estimated_budget: v }); }} />
                    </td>
                    <td className={`${td}`}>
                      <input key={k} type="datetime-local" defaultValue={toISTInput(l.follow_up_at)}
                        className={`cell-input ${overdue ? "font-medium text-rose-400" : ""}`}
                        onBlur={(e) => { const v = fromISTInput(e.target.value); if (v !== (l.follow_up_at ? new Date(l.follow_up_at).toISOString() : null)) save(l, { follow_up_at: v }); }} />
                      {overdue && <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-rose-400">Overdue</p>}
                    </td>
                    <td className={`${td}`}>
                      <div className="flex items-center">
                        <input key={k} type="datetime-local" defaultValue={toISTInput(l.last_contacted_at)} className="cell-input"
                          onBlur={(e) => { const v = fromISTInput(e.target.value); if (v !== (l.last_contacted_at ? new Date(l.last_contacted_at).toISOString() : null)) save(l, { last_contacted_at: v }); }} />
                        <button title="Mark contacted now" onClick={() => save(l, { last_contacted_at: new Date().toISOString() })}
                          className="rounded px-1.5 py-1 text-xs text-mute hover:bg-char hover:text-white">Now</button>
                      </div>
                    </td>
                    <td className={`${td}`}>
                      <input key={k} type="number" min={0} step="any" defaultValue={l.deal_value ?? ""} placeholder="—"
                        className="cell-input tabular-nums"
                        onBlur={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); if (v !== (l.deal_value == null ? null : Number(l.deal_value))) save(l, { deal_value: v }); }} />
                    </td>
                    <td className={`${td}`}>
                      <input key={k} defaultValue={l.remarks ?? ""} placeholder="Add remark…" className="cell-input" title={l.remarks ?? ""}
                        onBlur={(e) => (e.target.value.trim() || null) !== l.remarks && save(l, { remarks: e.target.value.trim() || null })} />
                    </td>
                    <td className={`${td} whitespace-nowrap pr-4`}>
                      <div className="flex items-center gap-1">
                        <a href={whatsappLink(l.phone)} target="_blank" rel="noopener noreferrer" title="Open WhatsApp chat"
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25">
                          <WhatsAppIcon /> Chat
                        </a>
                        {mode === "all" && !CLOSED_STATUSES.includes(l.status) && (
                          <button
                            onClick={() => sendToFollowUp(l)}
                            title="Send directly to Follow-Ups"
                            className="rounded-md bg-amber-500/15 px-2 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/25"
                          >
                            Follow-Up
                          </button>
                        )}
                        <button onClick={() => setDetail(l)} className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-char hover:text-white">View</button>
                        {isAdmin && (
                          <button onClick={() => remove(l)} className="rounded-md px-2 py-1 text-xs text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300">Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-xs text-mute">
          <span>{count} lead{count === 1 ? "" : "s"}{mode === "all" && " · edits save automatically"}</span>
          {pages > 1 && (
            <div className="flex items-center gap-2">
              <button className="btn-ghost px-2 py-1 text-xs" disabled={page <= 1}
                onClick={() => { const p = new URLSearchParams(params.toString()); p.set("page", String(page - 1)); router.replace(`${pathname}?${p}`); }}>Prev</button>
              <span>Page {page} of {pages}</span>
              <button className="btn-ghost px-2 py-1 text-xs" disabled={page >= pages}
                onClick={() => { const p = new URLSearchParams(params.toString()); p.set("page", String(page + 1)); router.replace(`${pathname}?${p}`); }}>Next</button>
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <AddLeadDialog isAdmin={isAdmin} bdes={activeBdes} services={services}
          onClose={() => setShowAdd(false)} onAdded={(m) => { say(m); load(); }} />
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setDetail(null)}>
          <aside onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto border-l border-line bg-coal p-5">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-mute">{leadCode(detail.lead_no)}</p>
                <h2 className="text-lg font-semibold">{detail.customer_name}</h2>
                <p className="text-sm text-zinc-400">{formatPhone(detail.phone)}</p>
              </div>
              <button onClick={() => setDetail(null)} className="text-mute hover:text-white" aria-label="Close">✕</button>
            </div>
            <a href={whatsappLink(detail.phone)} target="_blank" rel="noopener noreferrer"
              className="btn mb-5 w-full bg-emerald-500 text-black hover:bg-emerald-400"><WhatsAppIcon /> Open WhatsApp chat</a>
            {detail.first_message && (
              <div className="mb-5">
                <p className="label">First message</p>
                <p className="whitespace-pre-wrap rounded-lg bg-char p-3 text-sm text-zinc-200">{detail.first_message}</p>
              </div>
            )}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                ["Enquiry", formatDateTime(detail.created_at)],
                ["Source", detail.lead_source],
                ["Campaign", detail.campaign ?? "—"],
                ["Assigned BDE", detail.assigned_bde_id ? bdeName.get(detail.assigned_bde_id) ?? "—" : "Unassigned"],
                ["Assigned at", formatDateTime(detail.assigned_at)],
                ["Last WhatsApp msg", formatDateTime(detail.last_inbound_at)],
                ["Estimated budget", formatINR(detail.estimated_budget)],
                ["Deal value", formatINR(detail.deal_value)],
                ["Follow-up", formatDateTime(detail.follow_up_at)],
                ["Last contacted", formatDateTime(detail.last_contacted_at)],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-mute">{k}</dt><dd className="mt-0.5 text-zinc-200">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-5">
              <p className="label">Status</p>
              <StatusSelect value={detail.status} onChange={(v) => save(detail, { status: v })} />
            </div>
            <div className="mt-5">
              <p className="label">Remarks</p>
              <textarea key={detail.updated_at} rows={5} defaultValue={detail.remarks ?? ""} className="input"
                onBlur={(e) => (e.target.value.trim() || null) !== detail.remarks && save(detail, { remarks: e.target.value.trim() || null })} />
            </div>
            {isAdmin && (
              <button onClick={() => remove(detail)} className="btn-danger mt-6 w-full">Delete lead</button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
