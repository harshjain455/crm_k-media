"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { assignUnassignedAction } from "@/app/actions";

export default function AssignUnassignedButton({ count }: { count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-zinc-400">{msg}</span>}
      <button className="btn-primary" disabled={pending || count === 0}
        onClick={() => start(async () => {
          const r = await assignUnassignedAction();
          setMsg(r.error ?? (r.assigned ? `Assigned ${r.assigned} lead(s)` : "No BDE is available right now"));
          router.refresh();
        })}>
        {pending ? "Assigning…" : "Auto-assign now"}
      </button>
    </div>
  );
}
