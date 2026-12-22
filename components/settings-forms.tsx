"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { removeAvatarAction, sendTestAlertAction, updateMyProfileAction, updateSettingsAction, uploadAvatarAction } from "@/app/actions";
import type { AppSettings, Profile } from "@/lib/types";

const NOTIFY_PREF_KEY = "kmedia_desktop_alerts";

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-brand" : "bg-zinc-700"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full transition ${checked ? "left-[22px] bg-[#ffffff]" : "left-0.5 bg-zinc-300"}`} />
    </button>
  );
}

function Msg({ m }: { m?: { text: string; error?: boolean } }) {
  if (!m) return null;
  return <p className={`mt-3 rounded-lg border px-3 py-2 text-sm ${m.error ? "border-rose-500/30 bg-rose-500/10 text-rose-300" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"}`}>{m.text}</p>;
}

function EyeSvg({ off }: { off?: boolean }) {
  return off ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function PersonalSettings({ profile, avatarUrl: initialAvatar }: { profile: Profile; avatarUrl?: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [available, setAvailable] = useState(profile.is_available);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatar ?? null);
  const [uploading, setUploading] = useState(false);
  const [desktopAlerts, setDesktopAlerts] = useState(true);
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setMsg({ text: "Image must be 2 MB or smaller", error: true });
      return;
    }
    setUploading(true);
    setMsg(undefined);
    const fd = new FormData();
    fd.append("file", file);
    const r = await uploadAvatarAction(fd);
    if (r.error) {
      setMsg({ text: r.error, error: true });
    } else {
      setAvatarUrl(r.avatarUrl ?? null);
      await createClient().auth.refreshSession();
      setMsg({ text: "Profile photo updated" });
      router.refresh();
    }
    setUploading(false);
  }

  async function onAvatarRemove() {
    setUploading(true);
    setMsg(undefined);
    const r = await removeAvatarAction();
    if (r.error) {
      setMsg({ text: r.error, error: true });
    } else {
      setAvatarUrl(null);
      await createClient().auth.refreshSession();
      setMsg({ text: "Profile photo removed" });
      router.refresh();
    }
    setUploading(false);
  }

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NOTIFY_PREF_KEY);
      if (saved === "off") setDesktopAlerts(false);
    } catch {
      // ignore storage errors
    }
  }, []);

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await updateMyProfileAction({ full_name: fullName, phone: phone.trim() || null });
      setMsg(r.error ? { text: r.error, error: true } : { text: "Profile updated" });
      if (!r.error) router.refresh();
    });
  }

  function toggleAvailability(v: boolean) {
    setAvailable(v);
    start(async () => {
      const r = await updateMyProfileAction({ is_available: v });
      if (r.error) {
        setAvailable(!v);
        setMsg({ text: r.error, error: true });
      } else {
        setMsg({ text: v ? "You are now Available for new leads" : "Marked On Leave — new leads paused" });
        router.refresh();
      }
    });
  }

  function toggleAlerts(v: boolean) {
    setDesktopAlerts(v);
    try {
      window.localStorage.setItem(NOTIFY_PREF_KEY, v ? "on" : "off");
      if (v && "Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    } catch {
      // ignore storage errors
    }
    setMsg({ text: v ? "Desktop lead alerts enabled" : "Desktop lead alerts muted" });
  }

  return (
    <section className="card divide-y divide-zinc-800/80 px-5">
      <form onSubmit={saveProfile} className="py-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">My Profile</h2>
            <p className="mt-0.5 text-xs text-zinc-400">Update your display name and WhatsApp number for lead alerts.</p>
          </div>
          <span className="rounded-md bg-brand/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-light">
            {profile.role === "admin" ? "Admin" : "BDE"}
          </span>
        </div>
        <div className="mb-5 flex flex-wrap items-center gap-4 rounded-xl border border-zinc-800/80 bg-[#0d0d11] p-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={fullName || "Profile"}
              className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-brand/40"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-light to-brand text-xl font-bold uppercase text-white ring-2 ring-brand/35">
              {(fullName || profile.email || "U").slice(0, 2)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">Profile photo</p>
            <p className="mt-0.5 text-xs text-zinc-400">JPG, PNG, WebP or GIF · Max 2 MB</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <label className={`btn-ghost cursor-pointer px-3 py-1.5 text-xs ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploading}
                  onChange={onAvatarChange}
                />
                {uploading ? "Uploading…" : avatarUrl ? "Change photo" : "Upload photo"}
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onAvatarRemove}
                  className="btn-danger px-3 py-1.5 text-xs"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="my-name">Full name</label>
            <input id="my-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="my-phone">WhatsApp number</label>
            <input id="my-phone" className="input" inputMode="tel" placeholder="Enter WhatsApp number" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>

      {profile.role === "bde" && (
        <div className="flex items-start justify-between gap-6 py-4">
          <div>
            <p className="text-sm font-medium text-white">Available for new leads</p>
            <p className="mt-0.5 text-xs text-zinc-400">
              {available
                ? "Active — new WhatsApp leads can be assigned to you automatically."
                : "On leave / busy — new leads will be routed to other available BDEs."}
            </p>
          </div>
          <Toggle checked={available} disabled={pending} onChange={toggleAvailability} />
        </div>
      )}

      <div className="flex items-start justify-between gap-6 py-4">
        <div>
          <p className="text-sm font-medium text-white">Desktop lead notifications</p>
          <p className="mt-0.5 text-xs text-zinc-400">Show browser popup alerts in real time whenever a new lead arrives.</p>
        </div>
        <Toggle checked={desktopAlerts} onChange={toggleAlerts} />
      </div>

      {msg && (
        <div className="py-3">
          <Msg m={msg} />
        </div>
      )}
    </section>
  );
}

export function AdminSettings({ settings, webhookUrl, qrWebhookUrl, config, qrConfig }: {
  settings: AppSettings;
  webhookUrl: string;
  qrWebhookUrl: string;
  config: { verifyToken: boolean; appSecret: boolean; phoneNumberId: boolean; accessToken: boolean };
  qrConfig: { url: boolean; instanceId: boolean; token: boolean; secret: boolean; instanceDisplay: string | null };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  const [services, setServices] = useState(settings.services.join("\n"));
  const [tpl, setTpl] = useState(settings.notify_template_name);
  const [lang, setLang] = useState(settings.notify_template_lang);

  const qrAllOk = qrConfig.url && qrConfig.instanceId && qrConfig.token;

  const update = (patch: Parameters<typeof updateSettingsAction>[0], ok = "Saved") =>
    start(async () => {
      const r = await updateSettingsAction(patch);
      setMsg(r.error ? { text: r.error, error: true } : { text: ok });
      router.refresh();
    });

  const row = "flex items-start justify-between gap-6 py-4";
  return (
    <>
      {/* Green-API QR Live Status Card */}
      <section className="card mt-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">WhatsApp QR Connection (Green-API)</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              {qrConfig.instanceDisplay ? `Instance ID: ${qrConfig.instanceDisplay}` : "QR-linked WhatsApp bridge webhook"}
            </p>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            qrAllOk
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-amber-500/30 bg-amber-500/10 text-amber-300"
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${qrAllOk ? "bg-emerald-400" : "bg-amber-400"}`} />
            {qrAllOk ? "Connected" : "Needs Setup"}
          </span>
        </div>

        <div className="mt-3 flex gap-2">
          <input readOnly value={qrWebhookUrl} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
          <button type="button" className="btn-ghost" onClick={() => navigator.clipboard.writeText(qrWebhookUrl).then(() => setMsg({ text: "QR Webhook URL copied" }))}>Copy</button>
        </div>

        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {([
            ["Green-API URL", qrConfig.url],
            ["Instance ID", qrConfig.instanceId],
            ["API Token", qrConfig.token],
            ["Webhook Secret", qrConfig.secret],
          ] as const).map(([k, ok]) => (
            <li key={k} className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-400" : "bg-rose-400"}`} />
              <span className={ok ? "text-zinc-200" : "text-zinc-500"}>{k}</span>
              <span className="text-xs text-mute">{ok ? "set" : "missing"}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Meta Official Webhook Card */}
      <section className="card mt-6 p-5">
        <h2 className="text-sm font-semibold text-white">WhatsApp Official API (Meta)</h2>
        <p className="mt-1 text-xs text-zinc-400">Optional backup if you connect Meta Business Cloud API later. Subscribe to the <code className="text-zinc-300">messages</code> field.</p>
        <div className="mt-3 flex gap-2">
          <input readOnly value={webhookUrl} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
          <button type="button" className="btn-ghost" onClick={() => navigator.clipboard.writeText(webhookUrl).then(() => setMsg({ text: "Meta Webhook URL copied" }))}>Copy</button>
        </div>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {([
            ["Verify token", config.verifyToken], ["App secret (signature check)", config.appSecret],
            ["Phone number ID", config.phoneNumberId], ["Access token (for BDE alerts)", config.accessToken],
          ] as const).map(([k, ok]) => (
            <li key={k} className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-400" : "bg-rose-400"}`} />
              <span className={ok ? "text-zinc-300" : "text-zinc-500"}>{k}</span>
              <span className="text-xs text-mute">{ok ? "set" : "missing"}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card mt-6 divide-y divide-zinc-800/80 px-5">
        <div className={row}>
          <div>
            <p className="text-sm font-medium text-white">Auto-assign new leads</p>
            <p className="text-xs text-zinc-400">Randomly share new WhatsApp leads among available BDEs, keeping counts balanced. When off, leads arrive unassigned.</p>
          </div>
          <Toggle checked={settings.auto_assign} disabled={pending} onChange={(v) => update({ auto_assign: v })} />
        </div>
        <div className={row}>
          <div>
            <p className="text-sm font-medium text-white">WhatsApp alert to BDE</p>
            <p className="text-xs text-zinc-400">Send the assigned BDE a WhatsApp template message for each new lead. In-app alerts are always on.</p>
          </div>
          <Toggle checked={settings.notify_bde_whatsapp} disabled={pending} onChange={(v) => update({ notify_bde_whatsapp: v })} />
        </div>
        <div className="py-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2"><label className="label">Alert template name</label><input className="input" value={tpl} onChange={(e) => setTpl(e.target.value)} /></div>
            <div><label className="label">Template language</label><input className="input" value={lang} onChange={(e) => setLang(e.target.value)} /></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" disabled={pending} onClick={() => update({ notify_template_name: tpl.trim(), notify_template_lang: lang.trim() })}>Save template</button>
            <button type="button" className="btn-ghost" disabled={pending} onClick={() => start(async () => {
              const r = await sendTestAlertAction();
              setMsg(r.error ? { text: r.error, error: true } : { text: "Test alert sent to your WhatsApp" });
            })}>Send test alert to me</button>
          </div>
        </div>
        <div className="py-4">
          <label className="label">Services (one per line)</label>
          <textarea rows={7} className="input" value={services} onChange={(e) => setServices(e.target.value)} />
          <button type="button" className="btn-ghost mt-3" disabled={pending}
            onClick={() => update({ services: services.split("\n").map((s) => s.trim()).filter(Boolean) }, "Services saved")}>Save services</button>
        </div>
      </section>
      <Msg m={msg} />
    </>
  );
}

export function PasswordForm() {
  const [pending, start] = useTransition();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();

  return (
    <form className="card mt-6 p-5" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form); start(async () => {
      const p = String(fd.get("password")), c = String(fd.get("confirm"));
      if (p.length < 8) return setMsg({ text: "Use at least 8 characters", error: true });
      if (p !== c) return setMsg({ text: "Passwords don't match", error: true });
      const { error } = await createClient().auth.updateUser({ password: p });
      setMsg(error ? { text: error.message, error: true } : { text: "Password changed successfully" });
      if (!error) form.reset();
    }); }}>
      <h2 className="text-sm font-semibold text-white">Change your password</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <input name="password" type={showNew ? "text" : "password"} placeholder="New password" autoComplete="new-password" className="input pr-9" />
          <button type="button" onClick={() => setShowNew((v) => !v)} aria-label="Toggle password visibility"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white">
            <EyeSvg off={showNew} />
          </button>
        </div>
        <div className="relative">
          <input name="confirm" type={showConfirm ? "text" : "password"} placeholder="Confirm password" autoComplete="new-password" className="input pr-9" />
          <button type="button" onClick={() => setShowConfirm((v) => !v)} aria-label="Toggle confirm password visibility"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white">
            <EyeSvg off={showConfirm} />
          </button>
        </div>
        <button className="btn-primary" disabled={pending}>{pending ? "Updating…" : "Update password"}</button>
      </div>
      <Msg m={msg} />
    </form>
  );
}
