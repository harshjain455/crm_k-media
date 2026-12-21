import "server-only";
import { createAdminClient } from "./supabase/admin";
import { sendLeadAlertTemplate } from "./whatsapp";
import { leadCode } from "./format";

/**
 * Notifies a BDE that a lead was assigned to them.
 * In-app alerts happen automatically via Supabase Realtime; this sends the optional WhatsApp alert.
 */
export async function notifyBdeOfLead(leadId: string) {
  try {
    const db = createAdminClient();
    const [{ data: settings }, { data: lead }] = await Promise.all([
      db.from("app_settings").select("*").eq("id", 1).single(),
      db.from("leads").select("lead_no, customer_name, phone, service_required, assigned_bde_id").eq("id", leadId).single(),
    ]);
    if (!settings?.notify_bde_whatsapp || !lead?.assigned_bde_id) return;
    const { data: bde } = await db.from("profiles").select("full_name, phone, is_active").eq("id", lead.assigned_bde_id).single();
    if (!bde?.phone || !bde.is_active) return;

    const summary = `${leadCode(lead.lead_no)} · ${lead.customer_name}${lead.service_required ? ` · ${lead.service_required}` : ""}`;
    const r = await sendLeadAlertTemplate({
      to: bde.phone, template: settings.notify_template_name, lang: settings.notify_template_lang,
      bdeName: bde.full_name, leadSummary: summary, customerPhone: lead.phone,
    });
    if (!r.ok) console.error("[notify] WhatsApp alert failed:", r.error);
  } catch (e) {
    console.error("[notify] error", e);
  }
}
