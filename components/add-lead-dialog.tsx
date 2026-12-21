"use client";

import { useState, useTransition } from "react";
import { addLeadAction } from "@/app/actions";
import { LEAD_SOURCES } from "@/lib/constants";
import { leadCode } from "@/lib/format";

export default function AddLeadDialog({ isAdmin, bdes, services, onClose, onAdded }: {
  isAdmin: boolean; bdes: { id: string; full_name: string }[]; services: string[];
  onClose: () => void; onAdded: (msg: string) => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  function submit(fd: FormData) {
    setError(undefined);
    const budget = String(fd.get("estimated_budget") || "");
    start(async () => {
      const r = await addLeadAction({
        customer_name: String(fd.get("customer_name") || ""),
        phone: String(fd.get("phone") || ""),
        business_name: String(fd.get("business_name") || ""),
        service_required: String(fd.get("service_required") || ""),
        lead_source: String(fd.get("lead_source") || "Manual"),
        estimated_budget: budget ? Number(budget) : null,
        remarks: String(fd.get("remarks") || ""),
        assign: String(fd.get("assign") || "auto"),
      });
      if (r.error) setError(r.error);
      else { onAdded(`Lead ${r.leadNo ? leadCode(r.leadNo) : ""} added`); onClose(); }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} onClick={(e) => e.stopPropagation()}
        className="card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 sm:rounded-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add lead</h2>
          <button type="button" onClick={onClose} className="text-mute hover:text-white" aria-label="Close">✕</button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Customer name *</label><input name="customer_name" required className="input" /></div>
          <div><label className="label">WhatsApp number *</label><input name="phone" required inputMode="tel" placeholder="98765 43210" className="input" /></div>
          <div><label className="label">Business name</label><input name="business_name" className="input" /></div>
          <div>
            <label className="label">Service required</label>
            <select name="service_required" className="input" defaultValue="">
              <option value="">—</option>
              {services.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Lead source</label>
            <select name="lead_source" className="input" defaultValue="Manual">
              {LEAD_SOURCES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div><label className="label">Estimated budget (₹)</label><input name="estimated_budget" type="number" min={0} step="any" className="input" /></div>
          {isAdmin && (
            <div className="sm:col-span-2">
              <label className="label">Assign to</label>
              <select name="assign" className="input" defaultValue="auto">
                <option value="auto">Auto (balanced random)</option>
                {bdes.map((b) => <option key={b.id} value={b.id}>{b.full_name}</option>)}
                <option value="none">Leave unassigned</option>
              </select>
            </div>
          )}
          <div className="sm:col-span-2"><label className="label">Remarks</label><textarea name="remarks" rows={2} className="input" /></div>
        </div>
        {!isAdmin && <p className="mt-3 text-xs text-mute">Leads you add are assigned to you.</p>}
        {error && <p className="mt-4 rounded-md bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Add lead"}</button>
        </div>
      </form>
    </div>
  );
}
