"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { leadCode } from "@/lib/format";

type Toast = { id: number; title: string; body: string };

/**
 * Listens for lead changes in real time:
 *  - BDEs get an alert (in-app + browser notification) when a lead is assigned to them.
 *  - Admins get an alert for every new lead.
 *  - Server-rendered pages refresh so numbers stay live.
 */
export default function RealtimeNotifier({ userId, isAdmin }: { userId: string; isAdmin: boolean }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const supabase = createClient();
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    const push = (title: string, body: string) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, title, body }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 8000);
      let alertsEnabled = true;
      try { alertsEnabled = window.localStorage.getItem("kmedia_desktop_alerts") !== "off"; } catch { /* ignore */ }
      if (alertsEnabled && typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
        new Notification(title, { body, icon: "/icon.svg" });
      }
    };

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        router.refresh();
        window.dispatchEvent(new Event("leads:changed"));
      }, 400);
    };

    const channel = supabase
      .channel(`leads-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, (payload) => {
        const n = payload.new as { lead_no?: number; customer_name?: string; assigned_bde_id?: string | null };
        const o = payload.old as { assigned_bde_id?: string | null };
        if (payload.eventType === "INSERT") {
          if (n.assigned_bde_id === userId) push("New lead assigned to you", `${leadCode(n.lead_no!)} · ${n.customer_name}`);
          else if (isAdmin) push("New lead received", `${leadCode(n.lead_no!)} · ${n.customer_name}`);
        } else if (payload.eventType === "UPDATE" && n.assigned_bde_id === userId && o?.assigned_bde_id !== userId) {
          push("Lead reassigned to you", `${leadCode(n.lead_no!)} · ${n.customer_name}`);
        }
        refresh();
      })
      .subscribe();

    // Keep realtime authorised as the session token refreshes.
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.access_token) supabase.realtime.setAuth(session.access_token);
    });

    return () => {
      clearTimeout(refreshTimer);
      sub.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [userId, isAdmin, router]);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto rounded-lg border border-line bg-char p-3 shadow-2xl shadow-black">
          <p className="text-sm font-semibold">{t.title}</p>
          <p className="mt-0.5 text-sm text-zinc-400">{t.body}</p>
        </div>
      ))}
    </div>
  );
}
