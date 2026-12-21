"use client";

import { STATUSES, STATUS_MAP } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

export default function StatusSelect({ value, onChange, disabled }: {
  value: LeadStatus; onChange: (v: LeadStatus) => void; disabled?: boolean;
}) {
  const s = STATUS_MAP[value];
  return (
    <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as LeadStatus)}
      className={`w-full cursor-pointer appearance-none rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset outline-none ${s.className}`}>
      {STATUSES.map((o) => <option key={o.value} value={o.value} className="bg-coal text-white">{o.label}</option>)}
    </select>
  );
}
