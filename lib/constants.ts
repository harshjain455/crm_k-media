import type { LeadStatus } from "./types";

export const TIMEZONE = "Asia/Kolkata";
export const CLOSED_STATUSES: LeadStatus[] = ["converted", "lost", "not_interested"];

export const STATUSES: { value: LeadStatus; label: string; className: string; dot: string }[] = [
  { value: "new",            label: "New Lead",           className: "bg-sky-500/15 text-sky-300 ring-sky-500/30",          dot: "bg-sky-400" },
  { value: "contacted",      label: "Contacted",          className: "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30", dot: "bg-indigo-400" },
  { value: "interested",     label: "Interested",         className: "bg-teal-500/15 text-teal-300 ring-teal-500/30",       dot: "bg-teal-400" },
  { value: "not_interested", label: "Not Interested",     className: "bg-zinc-500/20 text-zinc-300 ring-zinc-500/30",       dot: "bg-zinc-400" },
  { value: "follow_up",      label: "Follow-Up Required", className: "bg-amber-500/15 text-amber-300 ring-amber-500/30",    dot: "bg-amber-400" },
  { value: "meeting",        label: "Meeting Scheduled",  className: "bg-violet-500/15 text-violet-300 ring-violet-500/30", dot: "bg-violet-400" },
  { value: "proposal",       label: "Proposal Sent",      className: "bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30", dot: "bg-fuchsia-400" },
  { value: "negotiation",    label: "Negotiation",        className: "bg-orange-500/15 text-orange-300 ring-orange-500/30", dot: "bg-orange-400" },
  { value: "converted",      label: "Converted",          className: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30", dot: "bg-emerald-400" },
  { value: "lost",           label: "Lost",               className: "bg-rose-500/15 text-rose-300 ring-rose-500/30",       dot: "bg-rose-400" },
];

export const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.value, s])) as Record<
  LeadStatus, (typeof STATUSES)[number]
>;

export const LEAD_SOURCES = ["WhatsApp", "WhatsApp Ad", "Website", "Instagram", "Facebook", "Google", "Referral", "Walk-in", "Manual"];
