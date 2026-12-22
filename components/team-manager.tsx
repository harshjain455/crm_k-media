"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBdeAction, deleteMemberAction, resetPasswordAction, setMemberActiveAction, updateMemberAction } from "@/app/actions";
import { formatPhone } from "@/lib/format";
import type { Profile } from "@/lib/types";

export default function TeamManager({ team, currentUserId }: { team: Profile[]; currentUserId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  const [showAdd, setShowAdd] = useState(false);

  const run = (fn: () => Promise<{ error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.error ? { text: r.error, error: true } : { text: ok });
      if (!r.error) router.refresh();
    });

  function add(fd: FormData) {
    run(async () => {
      const r = await createBdeAction({
        full_name: String(fd.get("full_name")), email: String(fd.get("email")),
        password: String(fd.get("password")), phone: String(fd.get("phone") || ""),
        role: fd.get("role") === "admin" ? "admin" : "bde",
      });
      if (!r.error) setShowAdd(false);
      return r;
    }, "Team member added. Share their email and password with them.");
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button className="btn-primary" onClick={() => setShowAdd((v) => !v)}>{showAdd ? "Cancel" : "+ Add team member"}</button>
      </div>

      {showAdd && (
        <form onSubmit={(e) => { e.preventDefault(); add(new FormData(e.currentTarget)); }} className="card mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div><label className="label">Full name</label><input name="full_name" required className="input" /></div>
          <div><label className="label">Login email</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Password (min 8)</label><input name="password" type="text" minLength={8} required className="input" /></div>
          <div><label className="label">WhatsApp (for alerts)</label><input name="phone" inputMode="tel" placeholder="98765 43210" className="input" /></div>
          <div>
            <label className="label">Role</label>
            <select name="role" className="input" defaultValue="bde"><option value="bde">BDE</option><option value="admin">Admin</option></select>
          </div>
          <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
            <button className="btn-primary" disabled={pending}>{pending ? "Adding…" : "Add member"}</button>
          </div>
        </form>
      )}

      {msg && (
        <div className={`mb-4 rounded-md px-3 py-2 text-sm ${msg.error ? "bg-rose-500/10 text-rose-300" : "bg-emerald-500/10 text-emerald-300"}`}>{msg.text}</div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-char text-left text-[11px] uppercase tracking-wider text-mute">
            <tr>
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
              <th className="px-4 py-2.5 font-medium">WhatsApp</th>
              <th className="px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5 font-medium">Receives leads</th>
              <th className="px-4 py-2.5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {team.map((m) => (
              <tr key={m.id} className={`border-t border-line ${m.is_active ? "" : "opacity-50"}`}>
                <td className="px-4 py-3 font-medium">{m.full_name}{m.id === currentUserId && <span className="ml-2 text-xs text-mute">(you)</span>}</td>
                <td className="px-4 py-3 text-zinc-400">{m.email}</td>
                <td className="px-4 py-3">
                  <button className="text-zinc-300 hover:text-white hover:underline" disabled={pending}
                    onClick={() => {
                      const v = window.prompt(`WhatsApp number for ${m.full_name} (used for lead alerts):`, m.phone ?? "");
                      if (v !== null) run(() => updateMemberAction(m.id, { phone: v.trim() || null }), "WhatsApp number updated");
                    }}>
                    {m.phone ? formatPhone(m.phone) : <span className="text-mute">Add</span>}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <select className="cell-input w-28 cursor-pointer" value={m.role} disabled={pending || m.id === currentUserId || !m.is_active}
                    onChange={(e) => run(() => updateMemberAction(m.id, { role: e.target.value as "bde" | "admin" }), "Role updated")}>
                    <option value="bde">BDE</option><option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  {m.role === "bde" && m.is_active ? (
                    <button disabled={pending}
                      onClick={() => run(() => updateMemberAction(m.id, { is_available: !m.is_available }), m.is_available ? "Marked unavailable" : "Marked available")}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${
                        m.is_available ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30" : "bg-amber-500/15 text-amber-300 ring-amber-500/30"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${m.is_available ? "bg-emerald-400" : "bg-amber-400"}`} />
                      {m.is_available ? "Available" : "Unavailable"}
                    </button>
                  ) : <span className="text-xs text-mute">{m.is_active ? "—" : "Removed"}</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  {m.id !== currentUserId && (
                    <div className="flex justify-end gap-2">
                      {m.is_active && (
                        <button className="btn-ghost px-2.5 py-1 text-xs" disabled={pending}
                          onClick={() => {
                            const p = window.prompt(`New password for ${m.full_name} (min 8 characters):`);
                            if (p) run(() => resetPasswordAction(m.id, p), "Password updated");
                          }}>Reset password</button>
                      )}
                      {m.is_active ? (
                        <button className="btn-danger px-2.5 py-1 text-xs" disabled={pending}
                          onClick={() => {
                            if (window.confirm(`Remove ${m.full_name}? They will lose access and stop receiving leads. Their existing leads stay assigned to them; reassign them from Leads if needed.`))
                              run(() => setMemberActiveAction(m.id, false), `${m.full_name} removed`);
                          }}>Remove</button>
                      ) : (
                        <>
                          <button className="btn-ghost px-2.5 py-1 text-xs" disabled={pending}
                            onClick={() => run(() => setMemberActiveAction(m.id, true), `${m.full_name} restored`)}>Restore</button>
                          <button className="btn-danger px-2.5 py-1 text-xs" disabled={pending}
                            onClick={() => {
                              if (window.confirm(`Permanently delete ${m.full_name}? Their account will be removed completely and any leads assigned to them will become unassigned.`))
                                run(() => deleteMemberAction(m.id), `${m.full_name} deleted permanently`);
                            }}>Delete</button>
                        </>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-mute">
        New WhatsApp leads are shared at random among BDEs that are active and available, balanced so each gets roughly the same number.
      </p>
    </div>
  );
}
