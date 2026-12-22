import { istDayEnd, istDayStart } from "./format";

export type LeadFilters = {
  q?: string;
  bde?: string;        // profile id, or "unassigned"
  status?: string;
  service?: string;
  from?: string;       // YYYY-MM-DD (IST)
  to?: string;         // YYYY-MM-DD (IST)
  followups?: "overdue" | "today" | "upcoming" | "all";
};

export function filtersFromParams(p: URLSearchParams): LeadFilters {
  const get = (k: string) => p.get(k) || undefined;
  return {
    q: get("q"), bde: get("bde"), status: get("status"), service: get("service"),
    from: get("from"), to: get("to"), followups: get("followups") as LeadFilters["followups"],
  };
}

export function filtersToParams(f: LeadFilters) {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => { if (v) p.set(k, String(v)); });
  return p;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyLeadFilters<Q extends Record<string, any>>(query: Q, f: LeadFilters): Q {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = query;
  if (f.q) {
    const term = f.q.replace(/[,()*%]/g, " ").trim();
    const digits = term.replace(/\D/g, "");
    const ors = [`customer_name.ilike.%${term}%`, `business_name.ilike.%${term}%`];
    if (digits.length >= 3) ors.push(`phone.ilike.%${digits}%`);
    if (/^km-?\d+$/i.test(term)) ors.push(`lead_no.eq.${Number(term.replace(/\D/g, ""))}`);
    q = q.or(ors.join(","));
  }
  if (f.bde === "unassigned") q = q.is("assigned_bde_id", null);
  else if (f.bde) q = q.eq("assigned_bde_id", f.bde);
  if (f.status) q = q.eq("status", f.status);
  if (f.service) q = q.eq("service_required", f.service);
  if (f.from) q = q.gte("created_at", istDayStart(f.from));
  if (f.to) q = q.lt("created_at", istDayEnd(f.to));
  if (f.followups) {
    const now = new Date();
    const istToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
    q = q.not("status", "in", "(converted,lost,not_interested)");
    if (f.followups === "all") {
      q = q.or("follow_up_at.not.is.null,status.eq.follow_up");
    } else {
      q = q.not("follow_up_at", "is", null);
      if (f.followups === "overdue") q = q.lt("follow_up_at", now.toISOString());
      if (f.followups === "today") q = q.gte("follow_up_at", istDayStart(istToday)).lt("follow_up_at", istDayEnd(istToday));
      if (f.followups === "upcoming") q = q.gte("follow_up_at", now.toISOString());
    }
  }
  return q as Q;
}
