import { headers } from "next/headers";
import PageHeader from "@/components/page-header";
import { AdminSettings, PasswordForm } from "@/components/settings-forms";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";
import { whatsappConfigured } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile, isAdmin } = await getSession();
  const { settings } = await getTeamAndSettings();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "your-domain.com";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");

  return (
    <>
      <PageHeader title="Settings" subtitle={`Signed in as ${profile.email} · Timezone IST · Currency INR`} />
      <div className="max-w-3xl">
        {isAdmin && settings && (
          <AdminSettings settings={settings} webhookUrl={`${proto}://${host}/api/whatsapp/webhook`} config={whatsappConfigured()} />
        )}
        <PasswordForm />
      </div>
    </>
  );
}
