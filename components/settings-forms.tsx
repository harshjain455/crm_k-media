"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { sendTestAlertAction, updateSettingsAction } from "@/app/actions";
import type { AppSettings } from "@/lib/types";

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
  return <p className={`mt-3 rounded-md px-3 py-2 text-sm ${m.error ? "bg-rose-500/10 text-rose-300" : "bg-emerald-500/10 text-emerald-300"}`}>{m.text}</p>;
}

export function AdminSettings({ settings, webhookUrl, config }: {
  settings: AppSettings; webhookUrl: string;
  config: { verifyToken: boolean; appSecret: boolean; phoneNumberId: boolean; accessToken: boolean };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  const [services, setServices] = useState(settings.services.join("\n"));
  const [tpl, setTpl] = useState(settings.notify_template_name);
  const [lang, setLang] = useState(settings.notify_template_lang);

  const update = (patch: Parameters<typeof updateSettingsAction>[0], ok = "Saved") =>
    start(async () => {
      const r = await updateSettingsAction(patch);
      setMsg(r.error ? { text: r.error, error: true } : { text: ok });
      router.refresh();
    });

  const row = "flex items-start justify-between gap-6 py-4";
  return (
    <>
      <section className="card p-5">
        <h2 className="text-sm font-semibold">WhatsApp connection</h2>
        <p className="mt-1 text-sm text-mute">Paste this callback URL in Meta → WhatsApp → Configuration → Webhook, and subscribe to the <code className="text-zinc-300">messages</code> field.</p>
        <div className="mt-3 flex gap-2">
          <input readOnly value={webhookUrl} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
          <button className="btn-ghost" onClick={() => navigator.clipboard.writeText(webhookUrl).then(() => setMsg({ text: "Copied" }))}>Copy</button>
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

      <section className="card mt-6 divide-y divide-line px-5">
        <div className={row}>
          <div>
            <p className="text-sm font-medium">Auto-assign new leads</p>
            <p className="text-sm text-mute">Randomly share new WhatsApp leads among available BDEs, keeping counts balanced. When off, leads arrive unassigned.</p>
          </div>
          <Toggle checked={settings.auto_assign} disabled={pending} onChange={(v) => update({ auto_assign: v })} />
        </div>
        <div className={row}>
          <div>
            <p className="text-sm font-medium">WhatsApp alert to BDE</p>
            <p className="text-sm text-mute">Send the assigned BDE a WhatsApp template message for each new lead. In-app alerts are always on.</p>
          </div>
          <Toggle checked={settings.notify_bde_whatsapp} disabled={pending} onChange={(v) => update({ notify_bde_whatsapp: v })} />
        </div>
        <div className="py-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2"><label className="label">Alert template name</label><input className="input" value={tpl} onChange={(e) => setTpl(e.target.value)} /></div>
            <div><label className="label">Template language</label><input className="input" value={lang} onChange={(e) => setLang(e.target.value)} /></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-ghost" disabled={pending} onClick={() => update({ notify_template_name: tpl.trim(), notify_template_lang: lang.trim() })}>Save template</button>
            <button className="btn-ghost" disabled={pending} onClick={() => start(async () => {
              const r = await sendTestAlertAction();
              setMsg(r.error ? { text: r.error, error: true } : { text: "Test alert sent to your WhatsApp" });
            })}>Send test alert to me</button>
          </div>
        </div>
        <div className="py-4">
          <label className="label">Services (one per line)</label>
          <textarea rows={8} className="input" value={services} onChange={(e) => setServices(e.target.value)} />
          <button className="btn-ghost mt-3" disabled={pending}
            onClick={() => update({ services: services.split("\n").map((s) => s.trim()).filter(Boolean) }, "Services saved")}>Save services</button>
        </div>
      </section>
      <Msg m={msg} />
    </>
  );
}

export function PasswordForm() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  return (
    <form className="card mt-6 p-5" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form); start(async () => {
      const p = String(fd.get("password")), c = String(fd.get("confirm"));
      if (p.length < 8) return setMsg({ text: "Use at least 8 characters", error: true });
      if (p !== c) return setMsg({ text: "Passwords don't match", error: true });
      const { error } = await createClient().auth.updateUser({ password: p });
      setMsg(error ? { text: error.message, error: true } : { text: "Password changed" });
      if (!error) form.reset();
    }); }}>
      <h2 className="text-sm font-semibold">Change your password</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <input name="password" type="password" placeholder="New password" autoComplete="new-password" className="input" />
        <input name="confirm" type="password" placeholder="Confirm password" autoComplete="new-password" className="input" />
        <button className="btn-primary" disabled={pending}>Update password</button>
      </div>
      <Msg m={msg} />
    </form>
  );
}
