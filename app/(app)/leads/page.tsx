import { Suspense } from "react";
import PageHeader from "@/components/page-header";
import LeadsTable from "@/components/leads-table";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";
import type { Lead } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const { supabase, profile, isAdmin } = await getSession();
  const [{ bdes, services }, { data, count }] = await Promise.all([
    getTeamAndSettings(),
    supabase.from("leads").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(0, 49),
  ]);
  return (
    <>
      <PageHeader title="Leads" subtitle={isAdmin ? "Every lead, live. Click any cell to edit." : "Leads assigned to you. Click any cell to edit."} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-line bg-coal" />}>
        <LeadsTable
          userId={profile.id}
          isAdmin={isAdmin}
          bdes={bdes}
          services={services}
          initialRows={(data ?? []) as Lead[]}
          initialCount={count ?? 0}
        />
      </Suspense>
    </>
  );
}
