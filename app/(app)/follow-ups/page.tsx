import { Suspense } from "react";
import PageHeader from "@/components/page-header";
import LeadsTable from "@/components/leads-table";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";
import { CLOSED_STATUSES } from "@/lib/constants";
import type { Lead } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage() {
  const { supabase, profile, isAdmin } = await getSession();
  const [{ bdes, services }, { data, count }] = await Promise.all([
    getTeamAndSettings(),
    supabase
      .from("leads")
      .select("*", { count: "exact" })
      .not("status", "in", `(${CLOSED_STATUSES.join(",")})`)
      .or("follow_up_at.not.is.null,status.eq.follow_up")
      .order("follow_up_at", { ascending: true, nullsFirst: false })
      .order("updated_at", { ascending: false })
      .range(0, 49),
  ]);
  return (
    <>
      <PageHeader title="Follow-Ups" subtitle="Every lead marked Follow-Up Required or with a scheduled follow-up date. Overdue ones are highlighted in red." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-line bg-coal" />}>
        <LeadsTable
          userId={profile.id}
          isAdmin={isAdmin}
          bdes={bdes}
          services={services}
          mode="followups"
          initialRows={(data ?? []) as Lead[]}
          initialCount={count ?? 0}
        />
      </Suspense>
    </>
  );
}
