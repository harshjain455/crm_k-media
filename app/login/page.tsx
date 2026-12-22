import LoginForm from "./login-form";
import LoginShowcase from "./login-showcase";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="relative grid min-h-screen w-full grid-cols-1 bg-ink text-white lg:grid-cols-[1.08fr_0.92fr]">
      {/* Left Panel: Interactive 3D Social Marketing Agency Showcase */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-line/70 bg-[#070709] p-10 lg:flex xl:p-14">
        {/* Animated drifting crimson & slate glows */}
        <div
          aria-hidden
          className="orb-drift pointer-events-none absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full bg-brand/25 blur-[140px]"
        />
        <div
          aria-hidden
          className="orb-drift-slow pointer-events-none absolute -bottom-28 right-0 h-[420px] w-[420px] rounded-full bg-brand/15 blur-[130px]"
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
        <div className="rise relative z-10 flex items-center justify-between" style={{ ["--d" as string]: "0.05s" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/kmedia-logo.png"
            alt="Kmedia"
            className="h-11 w-auto object-contain drop-shadow-[0_4px_20px_rgba(225,29,46,0.35)]"
          />
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live Pipeline &middot; IST
          </span>
        </div>

        {/* Interactive 3D Stage */}
        <LoginShowcase />

        {/* Bottom Copy */}
        <div className="rise relative z-10 max-w-md space-y-2" style={{ ["--d" as string]: "0.18s" }}>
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
        {/* Subtle ambient glow */}
        <div
          aria-hidden
          className="orb-drift pointer-events-none absolute left-1/2 top-0 h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px] lg:hidden"
        />

        <div className="rise relative z-10 w-full max-w-[400px]" style={{ ["--d" as string]: "0.1s" }}>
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
