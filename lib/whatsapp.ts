import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

const GRAPH = () => `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION || "v26.0"}`;

export function whatsappConfigured() {
  return {
    verifyToken: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
    appSecret: Boolean(process.env.WHATSAPP_APP_SECRET),
    phoneNumberId: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID),
    accessToken: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
  };
}

/** Verifies Meta's X-Hub-Signature-256 header against the raw request body. */
export function verifySignature(rawBody: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(header.slice(7), "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Sends the "new lead" alert to a BDE's WhatsApp using an approved template.
 * Template body must have 3 variables: {{1}} BDE name, {{2}} lead summary, {{3}} customer number.
 */
export async function sendLeadAlertTemplate(opts: {
  to: string; template: string; lang: string; bdeName: string; leadSummary: string; customerPhone: string;
}) {
  const id = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!id || !token) return { ok: false, error: "WhatsApp API is not configured" };

  const res = await fetch(`${GRAPH()}/${id}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: opts.to,
      type: "template",
      template: {
        name: opts.template,
        language: { code: opts.lang },
        components: [{
          type: "body",
          parameters: [
            { type: "text", text: opts.bdeName.slice(0, 60) || "there" },
            { type: "text", text: opts.leadSummary.slice(0, 200) },
            { type: "text", text: `+${opts.customerPhone}` },
          ],
        }],
      },
    }),
  });
  if (!res.ok) return { ok: false, error: await res.text() };
  return { ok: true };
}
