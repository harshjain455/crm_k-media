import { NextResponse, after } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyBdeOfLead } from "@/lib/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GreenMessageData = {
  typeMessage?: string;
  textMessageData?: { textMessage?: string };
  extendedTextMessageData?: { text?: string; description?: string; title?: string };
  imageMessageData?: { caption?: string };
  videoMessageData?: { caption?: string };
  documentMessageData?: { caption?: string; fileName?: string };
  audioMessageData?: { fileName?: string };
  buttonsResponseMessage?: { selectedDisplayText?: string; selectedButtonText?: string };
  listResponseMessage?: { title?: string };
  templateButtonReplyMessage?: { selectedDisplayText?: string };
};

type GreenWebhookBody = {
  typeWebhook?: string;
  idMessage?: string;
  timestamp?: number;
  instanceData?: { idInstance?: number; wid?: string; typeInstance?: string };
  senderData?: {
    chatId?: string;
    sender?: string;
    senderName?: string;
    senderContactName?: string;
    chatName?: string;
  };
  messageData?: GreenMessageData;
};

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function isAuthorized(req: Request): boolean {
  const secret = process.env.QR_WEBHOOK_SECRET?.trim();
  if (!secret) return true; // If not set yet, allow during initial setup.

  const authHeader = req.headers.get("authorization") ?? "";
  if (authHeader.startsWith("Bearer ")) {
    if (safeEqual(authHeader.slice(7).trim(), secret)) return true;
  }
  const url = new URL(req.url);
  const queryToken = url.searchParams.get("token")?.trim();
  if (queryToken && safeEqual(queryToken, secret)) return true;

  const customHeader = req.headers.get("x-webhook-secret")?.trim();
  if (customHeader && safeEqual(customHeader, secret)) return true;

  return false;
}

function extractText(m?: GreenMessageData): string {
  if (!m) return "[message]";
  if (m.textMessageData?.textMessage) return m.textMessageData.textMessage;
  if (m.extendedTextMessageData?.text) return m.extendedTextMessageData.text;
  if (m.imageMessageData?.caption) return m.imageMessageData.caption;
  if (m.videoMessageData?.caption) return m.videoMessageData.caption;
  if (m.documentMessageData?.caption) return m.documentMessageData.caption;
  if (m.buttonsResponseMessage?.selectedDisplayText) return m.buttonsResponseMessage.selectedDisplayText;
  if (m.buttonsResponseMessage?.selectedButtonText) return m.buttonsResponseMessage.selectedButtonText;
  if (m.listResponseMessage?.title) return m.listResponseMessage.title;
  if (m.templateButtonReplyMessage?.selectedDisplayText) return m.templateButtonReplyMessage.selectedDisplayText;
  if (m.documentMessageData?.fileName) return `[document: ${m.documentMessageData.fileName}]`;
  return `[${m.typeMessage || "message"}]`;
}

function detectSource(text: string) {
  const tag = text.match(/\[(?:src|source|ref|campaign)\s*[:=]\s*([^\]]{2,60})\]/i);
  if (tag) return { source: "WhatsApp", campaign: tag[1].trim() };
  return { source: "WhatsApp", campaign: null };
}

function normalizePhone(chatId: string): string {
  return chatId.replace(/@.+$/, "").replace(/\D/g, "");
}

/** Health check so you can verify the webhook endpoint is live. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    provider: "green-api",
    secretConfigured: Boolean(process.env.QR_WEBHOOK_SECRET?.trim()),
  });
}

/** Receives incoming WhatsApp messages from Green-API (QR-linked device). */
export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  let body: GreenWebhookBody;
  try {
    body = (await req.json()) as GreenWebhookBody;
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  // Only capture incoming messages from real customers.
  if (body.typeWebhook !== "incomingMessageReceived") {
    return NextResponse.json({ ok: true, ignored: body.typeWebhook ?? "unknown" });
  }

  const chatId = body.senderData?.chatId ?? body.senderData?.sender ?? "";
  // Ignore groups, broadcast lists, status updates, and newsletters.
  if (
    !chatId ||
    chatId.endsWith("@g.us") ||
    chatId.endsWith("@newsletter") ||
    chatId.includes("status@broadcast") ||
    chatId.includes("broadcast")
  ) {
    return NextResponse.json({ ok: true, ignored: "non-direct-chat" });
  }

  // Ignore messages sent by the linked business number itself.
  const ourWid = body.instanceData?.wid;
  if (ourWid && body.senderData?.sender === ourWid) {
    return NextResponse.json({ ok: true, ignored: "self-message" });
  }

  const phone = normalizePhone(chatId);
  if (phone.length < 8) {
    return NextResponse.json({ ok: true, ignored: "invalid-phone" });
  }

  const text = extractText(body.messageData);
  const { source, campaign } = detectSource(text);
  const name = (
    body.senderData?.senderName ||
    body.senderData?.senderContactName ||
    body.senderData?.chatName ||
    ""
  ).trim();

  const receivedAt = body.timestamp
    ? new Date(Number(body.timestamp) * 1000).toISOString()
    : new Date().toISOString();

  const db = createAdminClient();
  const { data, error } = await db.rpc("capture_whatsapp_lead", {
    p_phone: phone,
    p_name: name,
    p_message: text.slice(0, 2000),
    p_source: source,
    p_campaign: campaign,
    p_wa_message_id: body.idMessage ?? `green-${Date.now()}`,
    p_received_at: receivedAt,
  });

  if (error) {
    console.error("[qr-webhook] capture failed", error);
    return new Response("Error", { status: 500 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row?.is_new && row.assigned_bde_id) {
    after(() => notifyBdeOfLead(row.lead_id));
  }

  return NextResponse.json({
    ok: true,
    lead_id: row?.lead_id ?? null,
    is_new: Boolean(row?.is_new),
  });
}
