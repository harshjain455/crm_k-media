import { headers } from "next/headers";
import PageHeader from "@/components/page-header";
import { AdminSettings, PasswordForm, PersonalSettings } from "@/components/settings-forms";
import { getSession } from "@/lib/session";
import { getTeamAndSettings } from "@/lib/data";
import { whatsappConfigured } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile, avatarUrl, isAdmin } = await getSession();
  const { settings } = await getTeamAndSettings();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "your-domain.com";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const baseUrl = `${proto}://${host}`;

  const qrConfig = {
    url: Boolean(process.env.GREEN_API_URL?.trim()),
    instanceId: Boolean(process.env.GREEN_API_INSTANCE_ID?.trim()),
    token: Boolean(process.env.GREEN_API_TOKEN?.trim()),
    secret: Boolean(process.env.QR_WEBHOOK_SECRET?.trim()),
    instanceDisplay: process.env.GREEN_API_INSTANCE_ID?.trim() || null,
  };

  return (
    <>
      <PageHeader title="Settings" subtitle={`Signed in as ${profile.email} · Timezone IST · Currency INR`} />
      <div className="max-w-3xl">
        <PersonalSettings profile={profile} avatarUrl={avatarUrl} />
        {isAdmin && settings && (
          <AdminSettings
            settings={settings}
            webhookUrl={`${baseUrl}/api/whatsapp/webhook`}
            qrWebhookUrl={`${baseUrl}/api/whatsapp/qr-webhook`}
            config={whatsappConfigured()}
            qrConfig={qrConfig}
          />
        )}
        <PasswordForm />
      </div>
    </>
  );
}
