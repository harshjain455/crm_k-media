import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifySignature } from "@/lib/whatsapp";
import { notifyBdeOfLead } from "@/lib/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Meta webhook verification handshake. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

type WaMessage = {
  from: string; id: string; timestamp: string; type: string;
  text?: { body: string };
  button?: { text: string };
  interactive?: { button_reply?: { title: string }; list_reply?: { title: string } };
  referral?: { source_url?: string; source_id?: string; source_type?: string; headline?: string; body?: string; ctwa_clid?: string };
};
type WaValue = {
  metadata?: { phone_number_id?: string };
  contacts?: { profile?: { name?: string }; wa_id: string }[];
  messages?: WaMessage[];
};

function messageText(m: WaMessage) {
  if (m.text?.body) return m.text.body;
  if (m.button?.text) return m.button.text;
  if (m.interactive?.button_reply?.title) return m.interactive.button_reply.title;
  if (m.interactive?.list_reply?.title) return m.interactive.list_reply.title;
  return `[${m.type} message]`;
}

/** Works out lead source + campaign from a Click-to-WhatsApp ad referral or a tagged pre-filled message. */
function detectSource(m: WaMessage, text: string) {
  if (m.referral) {
    const type = (m.referral.source_type || "ad").toLowerCase();
    const source = type === "ad" ? "WhatsApp Ad" : `WhatsApp ${type[0].toUpperCase()}${type.slice(1)}`;
    const campaign = m.referral.headline || m.referral.source_id || m.referral.source_url || null;
    return { source, campaign };
  }
  // Pre-filled wa.me links can carry a tag, e.g. "Hi KMEDIA! [src: Instagram Bio]"
  const tag = text.match(/\[(?:src|source|ref|campaign)\s*[:=]\s*([^\]]{2,60})\]/i);
  if (tag) return { source: "WhatsApp", campaign: tag[1].trim() };
  return { source: "WhatsApp", campaign: null };
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let body: { object?: string; entry?: { changes?: { field: string; value: WaValue }[] }[] };
  try { body = JSON.parse(raw); } catch { return new Response("Bad request", { status: 400 }); }
  if (body.object !== "whatsapp_business_account") return NextResponse.json({ ok: true });

  const db = createAdminClient();
  const ourNumber = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const toNotify: string[] = [];

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      const v = change.value;
      if (ourNumber && v.metadata?.phone_number_id && v.metadata.phone_number_id !== ourNumber) continue;
      for (const m of v.messages ?? []) {
        const contact = v.contacts?.find((c) => c.wa_id === m.from) ?? v.contacts?.[0];
        const text = messageText(m);
        const { source, campaign } = detectSource(m, text);
        const { data, error } = await db.rpc("capture_whatsapp_lead", {
          p_phone: m.from,
          p_name: contact?.profile?.name ?? "",
          p_message: text.slice(0, 2000),
          p_source: source,
          p_campaign: campaign,
          p_wa_message_id: m.id,
          p_received_at: new Date(Number(m.timestamp) * 1000).toISOString(),
        });
        if (error) {
          console.error("[webhook] capture failed", error);
          // Non-200 makes Meta retry; duplicates are prevented by the phone-number check.
          return new Response("Error", { status: 500 });
        }
        const row = Array.isArray(data) ? data[0] : data;
        if (row?.is_new && row.assigned_bde_id) toNotify.push(row.lead_id);
      }
    }
  }

  // Send BDE alerts after responding so Meta gets a fast 200.
  if (toNotify.length) after(() => Promise.all(toNotify.map(notifyBdeOfLead)));
  return NextResponse.json({ ok: true });
}
