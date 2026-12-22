import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile } from "./types";

/** Current user + profile (request-deduplicated). Redirects to login if signed out or deactivated. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, phone, is_active, is_available, created_at")
    .eq("id", userId)
    .single<Profile>();
  if (!profile || !profile.is_active) redirect("/api/auth/signout?reason=inactive");
  return { supabase, userId, profile, isAdmin: profile.role === "admin" };
});

export async function requireAdmin() {
  const s = await getSession();
  if (!s.isAdmin) redirect("/dashboard");
  return s;
}
