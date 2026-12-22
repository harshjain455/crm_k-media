import Sidebar from "@/components/sidebar";
import RealtimeNotifier from "@/components/realtime-notifier";
import { getSession } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, avatarUrl, isAdmin } = await getSession();
  return (
    <div className="min-h-screen">
      <Sidebar name={profile.full_name || profile.email || "User"} role={profile.role} avatarUrl={avatarUrl} />
      <main className="lg:pl-60">
        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
      <RealtimeNotifier userId={profile.id} isAdmin={isAdmin} />
    </div>
  );
}
