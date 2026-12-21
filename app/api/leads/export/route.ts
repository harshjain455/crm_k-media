import { createClient } from "@/lib/supabase/server";
import { applyLeadFilters, filtersFromParams } from "@/lib/filters";
import { STATUS_MAP } from "@/lib/constants";
import { formatDateTime, formatPhone, leadCode } from "@/lib/format";
import type { Lead } from "@/lib/types";

export const dynamic = "force-dynamic";

const csvCell = (v: unknown, trusted = false) => {
  let s = v == null ? "" : String(v);
  if (!trusted && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // guard against spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { data: me } = await supabase.from("profiles").select("role, is_active").eq("id", user.id).single();
  if (me?.role !== "admin" || !me.is_active) return new Response("Admins only", { status: 403 });

  const filters = filtersFromParams(new URL(req.url).searchParams);
  const { data: profiles } = await supabase.from("profiles").select("id, full_name");
  const names = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

  const rows: Lead[] = [];
  for (let from = 0; ; from += 1000) {
    const q = applyLeadFilters(supabase.from("leads").select("*"), filters)
      .order("created_at", { ascending: false }).range(from, from + 999);
    const { data, error } = await q;
    if (error) return new Response(error.message, { status: 500 });
    rows.push(...(data as Lead[]));
    if (!data || data.length < 1000) break;
  }

  const header = ["Lead ID", "Date & Time (IST)", "Customer Name", "WhatsApp Number", "Business Name",
    "Service Required", "Lead Source", "Campaign", "Assigned BDE", "Lead Status", "Estimated Budget (INR)",
    "Follow-Up Date (IST)", "Last Contacted (IST)", "Deal Value (INR)", "Remarks", "First Message"];
  const lines = rows.map((l) => [
    leadCode(l.lead_no), formatDateTime(l.created_at), l.customer_name, { phone: formatPhone(l.phone) }, l.business_name,
    l.service_required, l.lead_source, l.campaign, l.assigned_bde_id ? names.get(l.assigned_bde_id) : "Unassigned",
    STATUS_MAP[l.status]?.label, l.estimated_budget, l.follow_up_at ? formatDateTime(l.follow_up_at) : "",
    l.last_contacted_at ? formatDateTime(l.last_contacted_at) : "", l.deal_value, l.remarks, l.first_message,
  ].map((v) => (v && typeof v === "object" && "phone" in v ? csvCell(v.phone, true) : csvCell(v))).join(","));

  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return new Response("\uFEFF" + [header.map((h) => csvCell(h)).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kmedia-leads-${date}.csv"`,
    },
  });
}
