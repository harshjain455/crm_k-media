"use client";

import { useState, useTransition } from "react";
import { addLeadAction } from "@/app/actions";
import { LEAD_SOURCES } from "@/lib/constants";
import { leadCode } from "@/lib/format";

const CUSTOM_SERVICE_VALUE = "__custom__";

const FIELD_CLASS =
  "w-full rounded-lg border border-zinc-700/90 bg-[#0d0d11] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/25 hover:border-zinc-500";
const LABEL_CLASS = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-300";

export default function AddLeadDialog({ isAdmin, bdes, services, onClose, onAdded }: {
  isAdmin: boolean; bdes: { id: string; full_name: string }[]; services: string[];
  onClose: () => void; onAdded: (msg: string) => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [selectedService, setSelectedService] = useState("");
  const [customService, setCustomService] = useState("");

  const isCustomService = selectedService === CUSTOM_SERVICE_VALUE;

  function submit(fd: FormData) {
    setError(undefined);
    const budget = String(fd.get("estimated_budget") || "");
    const serviceRequired = isCustomService ? customService.trim() : selectedService.trim();

    if (isCustomService && !serviceRequired) {
      setError("Please type the custom service required.");
      return;
    }

    start(async () => {
      const r = await addLeadAction({
        customer_name: String(fd.get("customer_name") || ""),
        phone: String(fd.get("phone") || ""),
        business_name: String(fd.get("business_name") || ""),
        service_required: serviceRequired,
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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => { e.preventDefault(); submit(new FormData(e.currentTarget)); }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-zinc-700/80 bg-[#16161b] shadow-[0_28px_80px_-16px_rgba(0,0,0,0.95)] sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Add New Lead</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              {isAdmin ? "Create a lead and assign it to your team." : "Enter customer details — it will be assigned to you."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700/80 bg-zinc-800/70 text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS} htmlFor="lead-customer-name">
              Customer name <span className="text-brand-light">*</span>
            </label>
            <input
              id="lead-customer-name"
              name="customer_name"
              required
              autoFocus
              placeholder="Enter full name"
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="lead-phone">
              WhatsApp number <span className="text-brand-light">*</span>
            </label>
            <input
              id="lead-phone"
              name="phone"
              required
              inputMode="tel"
              placeholder="Enter WhatsApp number"
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="lead-business-name">Business name</label>
            <input
              id="lead-business-name"
              name="business_name"
              placeholder="Company or brand name"
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="lead-service">Service required</label>
            <select
              id="lead-service"
              name="service_required"
              className={FIELD_CLASS}
              value={selectedService}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedService(v);
                if (v !== CUSTOM_SERVICE_VALUE) setCustomService("");
              }}
            >
              <option value="" className="bg-[#16161b] text-zinc-400">Select a service…</option>
              {services.map((s) => (
                <option key={s} value={s} className="bg-[#16161b] text-white">{s}</option>
              ))}
              <option value={CUSTOM_SERVICE_VALUE} className="bg-[#16161b] text-brand-light">
                + Type custom service…
              </option>
            </select>
          </div>

          {isCustomService && (
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS} htmlFor="lead-custom-service">
                Custom service name <span className="text-brand-light">*</span>
              </label>
              <input
                id="lead-custom-service"
                type="text"
                required
                autoFocus
                placeholder="Type the service manually (e.g. Video Editing, Podcast Setup)"
                className={FIELD_CLASS}
                value={customService}
                onChange={(e) => setCustomService(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className={LABEL_CLASS} htmlFor="lead-source">Lead source</label>
            <select
              id="lead-source"
              name="lead_source"
              className={FIELD_CLASS}
              defaultValue="Manual"
            >
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s} className="bg-[#16161b] text-white">{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="lead-budget">Estimated budget (₹)</label>
            <input
              id="lead-budget"
              name="estimated_budget"
              type="number"
              min={0}
              step="any"
              placeholder="e.g. 25000"
              className={FIELD_CLASS}
            />
          </div>

          {isAdmin && (
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS} htmlFor="lead-assign">Assign to</label>
              <select
                id="lead-assign"
                name="assign"
                className={FIELD_CLASS}
                defaultValue="auto"
              >
                <option value="auto" className="bg-[#16161b] text-white">Auto (balanced random)</option>
                {bdes.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#16161b] text-white">{b.full_name}</option>
                ))}
                <option value="none" className="bg-[#16161b] text-zinc-300">Leave unassigned</option>
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS} htmlFor="lead-remarks">Remarks</label>
            <textarea
              id="lead-remarks"
              name="remarks"
              rows={2}
              placeholder="Add any quick notes or requirements…"
              className={`${FIELD_CLASS} resize-none`}
            />
          </div>

          {error && (
            <p className="sm:col-span-2 rounded-lg border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#121216] px-6 py-4">
          <p className="text-xs text-zinc-400">
            {isAdmin ? "Saves instantly to Supabase." : "Leads you add are assigned to you."}
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(225,29,46,0.75)] transition hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
              disabled={pending}
            >
              {pending ? "Saving…" : "Add lead"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
