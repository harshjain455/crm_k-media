import PageHeader from "@/components/page-header";
import TeamManager from "@/components/team-manager";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";
import { formatPhone } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const { profile, isAdmin } = await getSession();
  const { team } = await getTeamAndSettings();

  if (!isAdmin) {
    return (
      <>
        <PageHeader title="Team" subtitle="Your colleagues" />
        <div className="card divide-y divide-line">
          {team.filter((m) => m.is_active).map((m) => (
            <div key={m.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="font-medium">{m.full_name}{m.id === profile.id && <span className="ml-2 text-xs text-mute">(you)</span>}</span>
              <span className="text-mute">{m.role === "admin" ? "Admin" : "BDE"}{m.phone ? ` · ${formatPhone(m.phone)}` : ""}</span>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Team" subtitle="Add or remove BDEs and control who receives new leads" />
      <TeamManager team={team} currentUserId={profile.id} />
    </>
  );
}
