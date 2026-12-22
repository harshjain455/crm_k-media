"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession, requireAdmin } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyBdeOfLead } from "@/lib/notify";
import { normalizePhone } from "@/lib/format";

type Result = { error?: string; ok?: boolean };

const friendly = (msg: string) => msg.replace(/^.*?Duplicate:/, "Duplicate:");

// ---------------- Leads ----------------

export async function addLeadAction(input: {
  customer_name: string; phone: string; business_name?: string; service_required?: string;
  lead_source?: string; estimated_budget?: number | null; remarks?: string; assign?: string; // "auto" | bde id | "none"
}): Promise<Result & { leadNo?: number }> {
  const { supabase, isAdmin, profile } = await getSession();
  const assign = input.assign ?? "auto";
  const { data, error } = await supabase.rpc("add_manual_lead", {
    p_name: input.customer_name,
    p_phone: input.phone,
    p_business: input.business_name ?? null,
    p_service: input.service_required ?? null,
    p_source: input.lead_source ?? "Manual",
    p_budget: input.estimated_budget ?? null,
    p_remarks: input.remarks ?? null,
    p_bde: isAdmin && assign !== "auto" && assign !== "none" ? assign : null,
    p_auto: isAdmin ? assign === "auto" : false,
  });
  if (error) return { error: friendly(error.message) };
  const row = Array.isArray(data) ? data[0] : data;
  if (row?.assigned_bde_id && row.assigned_bde_id !== profile.id) after(() => notifyBdeOfLead(row.lead_id));
  revalidatePath("/", "layout");
  return { ok: true, leadNo: row?.lead_no };
}

export async function reassignLeadAction(leadId: string, bdeId: string | null): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("leads").update({ assigned_bde_id: bdeId }).eq("id", leadId);
  if (error) return { error: error.message };
  if (bdeId) after(() => notifyBdeOfLead(leadId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteLeadAction(leadId: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("leads").delete().eq("id", leadId);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function assignUnassignedAction(): Promise<Result & { assigned?: number }> {
  const { supabase } = await requireAdmin();
  const { data: before } = await supabase.from("leads").select("id").is("assigned_bde_id", null);
  const { data, error } = await supabase.rpc("assign_unassigned_leads");
  if (error) return { error: error.message };
  const ids = (before ?? []).map((r) => r.id);
  if (ids.length) after(() => Promise.all(ids.map(notifyBdeOfLead)));
  revalidatePath("/", "layout");
  return { ok: true, assigned: data as number };
}

// ---------------- Team ----------------

export async function createBdeAction(input: {
  full_name: string; email: string; password: string; phone?: string; role?: "bde" | "admin";
}): Promise<Result> {
  await requireAdmin();
  if (!input.full_name.trim()) return { error: "Name is required" };
  if (input.password.length < 8) return { error: "Password must be at least 8 characters" };
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name.trim(),
      phone: input.phone ? normalizePhone(input.phone) : null,
      role: input.role === "admin" ? "admin" : "bde",
    },
  });
  if (error) return { error: error.message };
  revalidatePath("/team");
  return { ok: true };
}

export async function updateMemberAction(id: string, patch: {
  full_name?: string; phone?: string | null; is_available?: boolean; role?: "bde" | "admin";
}): Promise<Result> {
  const { supabase, profile } = await requireAdmin();
  if (id === profile.id && patch.role === "bde") return { error: "You can't remove your own admin access" };
  const clean: Record<string, unknown> = { ...patch };
  if (patch.phone !== undefined) clean.phone = patch.phone ? normalizePhone(patch.phone) : null;
  const { error } = await supabase.from("profiles").update(clean).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Removing a BDE blocks their login and stops new assignments. Their existing leads stay with them. */
export async function setMemberActiveAction(id: string, active: boolean): Promise<Result> {
  const { supabase, profile } = await requireAdmin();
  if (id === profile.id) return { error: "You can't remove yourself" };
  const admin = createAdminClient();
  const { error: banErr } = await admin.auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  if (banErr) return { error: banErr.message };
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Permanently deletes a removed team member from Auth and unassigns any leads linked to them. */
export async function deleteMemberAction(id: string): Promise<Result> {
  const { profile } = await requireAdmin();
  if (id === profile.id) return { error: "You can't delete yourself" };
  const admin = createAdminClient();

  // Safety: ensure only removed members can be permanently deleted.
  const { data: target, error: readErr } = await admin.from("profiles").select("id, is_active").eq("id", id).single();
  if (readErr || !target) return { error: "Team member not found" };
  if (target.is_active) return { error: "Remove the member first before deleting permanently" };

  // Unassign any leads linked to this member so no leads are lost or fail FK checks.
  const { error: unassignErr } = await admin.from("leads").update({ assigned_bde_id: null }).eq("assigned_bde_id", id);
  if (unassignErr) return { error: unassignErr.message };

  // Delete profile row (if not cascaded) and Auth user permanently.
  await admin.from("profiles").delete().eq("id", id);
  const { error: delErr } = await admin.auth.admin.deleteUser(id);
  if (delErr) return { error: delErr.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetPasswordAction(id: string, password: string): Promise<Result> {
  await requireAdmin();
  if (password.length < 8) return { error: "Password must be at least 8 characters" };
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  return error ? { error: error.message } : { ok: true };
}

// ---------------- Settings ----------------

export async function updateSettingsAction(patch: {
  auto_assign?: boolean; notify_bde_whatsapp?: boolean; notify_template_name?: string;
  notify_template_lang?: string; services?: string[];
}): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("app_settings").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function sendTestAlertAction(): Promise<Result> {
  const { profile } = await requireAdmin();
  const { data: settings } = await createAdminClient().from("app_settings").select("*").eq("id", 1).single();
  if (!profile.phone) return { error: "Add your WhatsApp number to your profile first" };
  const { sendLeadAlertTemplate } = await import("@/lib/whatsapp");
  const r = await sendLeadAlertTemplate({
    to: profile.phone, template: settings?.notify_template_name ?? "new_lead_alert", lang: settings?.notify_template_lang ?? "en",
    bdeName: profile.full_name, leadSummary: "KM-0000 · Test Customer · Test", customerPhone: "910000000000",
  });
  return r.ok ? { ok: true } : { error: r.error };
}

/** Lets any signed-in user (BDE or Admin) update their own profile & availability. */
export async function updateMyProfileAction(patch: {
  full_name?: string; phone?: string | null; is_available?: boolean;
}): Promise<Result> {
  const { profile } = await getSession();
  const clean: Record<string, unknown> = {};
  if (patch.full_name !== undefined) {
    const name = patch.full_name.trim();
    if (!name) return { error: "Name cannot be empty" };
    clean.full_name = name;
  }
  if (patch.phone !== undefined) {
    clean.phone = patch.phone ? normalizePhone(patch.phone) : null;
  }
  if (patch.is_available !== undefined && profile.role === "bde") {
    clean.is_available = patch.is_available;
  }
  if (!Object.keys(clean).length) return { ok: true };
  const { error } = await createAdminClient().from("profiles").update(clean).eq("id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Uploads a profile photo for the currently signed-in user to Supabase Storage `avatars` bucket. */
export async function uploadAvatarAction(formData: FormData): Promise<Result & { avatarUrl?: string }> {
  const { profile } = await getSession();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Please choose an image file" };
  if (!ALLOWED_AVATAR_TYPES.has(file.type)) return { error: "Only JPG, PNG, WebP, or GIF images are allowed" };
  if (file.size > 2 * 1024 * 1024) return { error: "Image must be 2 MB or smaller" };

  const admin = createAdminClient();
  const ext = EXT_MAP[file.type] ?? "jpg";
  const path = `${profile.id}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: upErr } = await admin.storage.from("avatars").upload(path, buffer, {
    contentType: file.type,
    upsert: true,
    cacheControl: "3600",
  });
  if (upErr) return { error: upErr.message };

  const { data: pub } = admin.storage.from("avatars").getPublicUrl(path);
  const avatarUrl = `${pub.publicUrl}?t=${Date.now()}`;

  const { data: existing } = await admin.auth.admin.getUserById(profile.id);
  const meta = { ...(existing.user?.user_metadata ?? {}), avatar_url: avatarUrl };
  const { error: metaErr } = await admin.auth.admin.updateUserById(profile.id, { user_metadata: meta });
  if (metaErr) return { error: metaErr.message };

  revalidatePath("/", "layout");
  return { ok: true, avatarUrl };
}

export async function removeAvatarAction(): Promise<Result> {
  const { profile } = await getSession();
  const admin = createAdminClient();
  const { data: existing } = await admin.auth.admin.getUserById(profile.id);
  const meta = { ...(existing.user?.user_metadata ?? {}), avatar_url: null };
  const { error } = await admin.auth.admin.updateUserById(profile.id, { user_metadata: meta });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
