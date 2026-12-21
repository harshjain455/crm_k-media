import { Suspense } from "react";
import PageHeader from "@/components/page-header";
import LeadsTable from "@/components/leads-table";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const { profile, isAdmin } = await getSession();
  const { bdes, services } = await getTeamAndSettings();
  return (
    <>
      <PageHeader title="Leads" subtitle={isAdmin ? "Every lead, live. Click any cell to edit." : "Leads assigned to you. Click any cell to edit."} />
      <Suspense fallback={<p className="text-mute">Loading…</p>}>
        <LeadsTable userId={profile.id} isAdmin={isAdmin} bdes={bdes} services={services} />
      </Suspense>
    </>
  );
}
