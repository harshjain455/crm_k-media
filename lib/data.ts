import "server-only";
import { cache } from "react";
import { getSession } from "./session";
import type { AppSettings, Profile } from "./types";

/** Request-deduplicated team & settings loader. */
export const getTeamAndSettings = cache(async () => {
  const { supabase } = await getSession();
  const [{ data: profiles }, { data: settings }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, phone, is_active, is_available, created_at")
      .order("full_name"),
    supabase.from("app_settings").select("*").eq("id", 1).single<AppSettings>(),
  ]);
  const team = (profiles ?? []) as Profile[];
  const bdes = team
    .filter((p) => p.role === "bde")
    .map((p) => ({ id: p.id, full_name: p.full_name, is_active: p.is_active }));
  return { team, bdes, settings, services: settings?.services ?? [] };
});
