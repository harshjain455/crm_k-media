import { Suspense } from "react";
import PageHeader from "@/components/page-header";
import LeadsTable from "@/components/leads-table";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage() {
  const { profile, isAdmin } = await getSession();
  const { bdes, services } = await getTeamAndSettings();
  return (
    <>
      <PageHeader title="Follow-Ups" subtitle="Open leads with a scheduled follow-up. Overdue ones are highlighted in red." />
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <LeadsTable userId={profile.id} isAdmin={isAdmin} bdes={bdes} services={services} mode="followups" />
      </Suspense>
    </>
  );
}
