import LoginForm from "./login-form";

const CHANNELS = [
  { name: "WhatsApp Leads", value: "Live Sync", dot: "bg-emerald-400" },
  { name: "Meta & IG Ads", value: "Auto-Tag", dot: "bg-brand-light" },
  { name: "Smart Routing", value: "Fair Split", dot: "bg-sky-400" },
] as const;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="relative grid min-h-screen w-full grid-cols-1 bg-ink text-white lg:grid-cols-[1.08fr_0.92fr]">
      {/* Left Panel: Social Marketing Agency Visual Showcase */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-line/70 bg-[#070709] p-10 lg:flex xl:p-14">
        {/* Ambient crimson & slate glows */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full bg-brand/20 blur-[140px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 right-0 h-[420px] w-[420px] rounded-full bg-brand/12 blur-[130px]"
        />
        {/* Subtle studio dot grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.22) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Transparent Logo (No background box) */}
        <div className="relative z-10 flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kmedia-logo.png"
            alt="Kmedia"
            className="h-11 w-auto object-contain drop-shadow-[0_4px_20px_rgba(225,29,46,0.3)]"
          />
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live Pipeline &middot; IST
          </span>
        </div>

        {/* Center Aesthetic Agency Showcase Card */}
        <div className="relative z-10 my-auto py-8">
          <div className="relative mx-auto max-w-lg">
            {/* Soft back glow */}
            <div
              aria-hidden
              className="absolute -inset-4 rounded-[32px] bg-gradient-to-br from-brand/20 via-transparent to-zinc-800/30 blur-2xl"
            />

            {/* Main Glassmorphic Growth Card */}
            <div className="relative rounded-3xl border border-white/10 bg-zinc-950/70 p-6 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    Agency Growth Engine
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                    Campaigns &rarr; Leads &rarr; Deals
                  </h2>
                </div>
                <span className="rounded-lg border border-brand/30 bg-brand/15 px-2.5 py-1 text-xs font-semibold text-brand-light">
                  24/7 Auto
                </span>
              </div>

              {/* Crisp SVG Growth Curve */}
              <div className="mt-5 rounded-2xl border border-white/[0.06] bg-black/50 p-4">
                <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Social Campaign Conversion Flow</span>
                  <span className="font-semibold text-emerald-400">+38.4% velocity</span>
                </div>
                <svg
                  viewBox="0 0 420 120"
                  className="h-28 w-full overflow-visible"
                  fill="none"
                  aria-hidden
                >
                  <defs>
                    <linearGradient id="kmediaArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e11d2e" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="kmediaLine" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#ff5a66" />
                      <stop offset="50%" stopColor="#e11d2e" />
                      <stop offset="100%" stopColor="#ffffff" />
                    </linearGradient>
                  </defs>
                  {/* Subtle guide lines */}
                  <line x1="0" y1="30" x2="420" y2="30" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
                  <line x1="0" y1="65" x2="420" y2="65" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
                  <line x1="0" y1="100" x2="420" y2="100" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
                  {/* Area fill */}
                  <path
                    d="M0 98 C55 92, 80 72, 130 74 C180 76, 205 42, 258 46 C312 50, 345 18, 420 12 L420 118 L0 118 Z"
                    fill="url(#kmediaArea)"
                  />
                  {/* Main curve */}
                  <path
                    d="M0 98 C55 92, 80 72, 130 74 C180 76, 205 42, 258 46 C312 50, 345 18, 420 12"
                    stroke="url(#kmediaLine)"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                  />
                  {/* Glowing points */}
                  <circle cx="130" cy="74" r="4" fill="#ff5a66" />
                  <circle cx="258" cy="46" r="4.5" fill="#e11d2e" />
                  <circle cx="420" cy="12" r="5" fill="#ffffff" />
                  <circle cx="420" cy="12" r="10" fill="#ffffff" opacity="0.2" />
                </svg>
              </div>

              {/* Channel Pills */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {CHANNELS.map((ch) => (
                  <div
                    key={ch.name}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${ch.dot}`} />
                      <span className="truncate text-[10px] font-medium text-zinc-400">
                        {ch.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white">{ch.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Floating mini notification card */}
            <div className="absolute -bottom-5 -right-4 hidden items-center gap-3 rounded-2xl border border-white/10 bg-coal/95 px-4 py-2.5 shadow-2xl backdrop-blur-xl sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/15 text-brand-light">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-white">Auto-assigned to BDE</p>
                <p className="text-[10px] text-zinc-400">Zero duplicate leads &middot; Realtime</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copy */}
        <div className="relative z-10 max-w-md space-y-2">
          <p className="text-lg font-medium leading-snug text-zinc-100">
            Built for high-velocity social media &amp; performance marketing teams.
          </p>
          <p className="text-xs text-zinc-500">
            Capture WhatsApp enquiries automatically, route fairly across BDEs, and track every deal in real time.
          </p>
        </div>
      </section>

      {/* Right Panel: Clean Modern Login */}
      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-12 sm:px-10">
        {/* Subtle mobile glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px] lg:hidden"
        />

        <div className="relative z-10 w-full max-w-[400px]">
          {/* Mobile Transparent Logo */}
          <div className="mb-8 flex justify-center lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kmedia-logo.png"
              alt="Kmedia"
              className="h-10 w-auto object-contain"
            />
          </div>

          <div className="mb-7 space-y-1.5 text-center lg:text-left">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Welcome back
            </h1>
            <p className="text-sm text-zinc-400">
              Sign in to access your K-MEDIA Lead Tracker workspace.
            </p>
          </div>

          <LoginForm
            initialError={
              error === "inactive"
                ? "Your account has been deactivated. Contact your admin."
                : undefined
            }
          />

          <p className="mt-8 text-center text-[11px] text-zinc-500 lg:text-left">
            Protected by Supabase Auth &middot; Row-Level Security Enabled
          </p>
        </div>
      </section>
    </main>
  );
}
