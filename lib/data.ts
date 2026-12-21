import "server-only";
import { getSession } from "./session";
import type { AppSettings, Profile } from "./types";

export async function getTeamAndSettings() {
  const { supabase } = await getSession();
  const [{ data: profiles }, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("*").order("full_name"),
    supabase.from("app_settings").select("*").eq("id", 1).single<AppSettings>(),
  ]);
  const team = (profiles ?? []) as Profile[];
  const bdes = team.filter((p) => p.role === "bde").map((p) => ({ id: p.id, full_name: p.full_name, is_active: p.is_active }));
  return { team, bdes, settings, services: settings?.services ?? [] };
}
