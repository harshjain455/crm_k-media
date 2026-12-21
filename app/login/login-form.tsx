"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const DEMO_ACCOUNTS = [
  {
    label: "Admin Access",
    role: "Admin",
    email: "admin@kmedia.in",
    password: "Demo@1234",
  },
  {
    label: "BDE Access",
    role: "BDE",
    email: "bde1@kmedia.in",
    password: "Demo@1234",
  },
] as const;

const REMEMBER_EMAIL_KEY = "kmedia_last_email";

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z" />
    </svg>
  );
}

export default function LoginForm({ initialError }: { initialError?: string }) {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState(initialError);
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);

  const loading = loadingTarget !== null;

  // Auto-fill remembered email & smart auto-focus
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        requestAnimationFrame(() => passwordRef.current?.focus());
      } else {
        requestAnimationFrame(() => emailRef.current?.focus());
      }
    } catch {
      emailRef.current?.focus();
    }
  }, []);

  async function signIn(targetEmail: string, targetPassword: string, source: string) {
    const cleanEmail = targetEmail.trim();
    if (!cleanEmail || !targetPassword) return;

    setLoadingTarget(source);
    setError(undefined);

    const { error } = await createClient().auth.signInWithPassword({
      email: cleanEmail,
      password: targetPassword,
    });

    if (error) {
      setError(
        error.message === "Invalid login credentials"
          ? "Incorrect email or password. Please verify your credentials."
          : error.message,
      );
      setLoadingTarget(null);
      passwordRef.current?.focus();
      return;
    }

    try {
      if (rememberEmail) {
        window.localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {
      // ignore storage errors
    }

    router.replace("/dashboard");
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await signIn(email, password, "form");
  }

  async function handleDemoLogin(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    await signIn(demoEmail, demoPassword, demoEmail);
  }

  function handlePasswordKeyEvent(e: React.KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(e.getModifierState("CapsLock"));
  }

  return (
    <div className="w-full space-y-6">
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Email Input */}
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-zinc-400"
          >
            Work Email
          </label>
          <div className="group flex items-center rounded-xl border border-line bg-coal/80 px-3.5 transition-all duration-200 focus-within:border-brand/70 focus-within:bg-coal focus-within:ring-2 focus-within:ring-brand/20 hover:border-zinc-600">
            <span className="mr-3 shrink-0 text-zinc-500 transition-colors group-focus-within:text-brand-light">
              <MailIcon />
            </span>
            <input
              ref={emailRef}
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@kmedia.in"
              className="w-full bg-transparent py-3 text-sm text-white placeholder:text-zinc-500 outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-medium uppercase tracking-[0.12em] text-zinc-400"
            >
              Password
            </label>
            {capsLockOn && (
              <span className="text-[11px] font-medium text-amber-400">
                Caps Lock is ON
              </span>
            )}
          </div>
          <div className="group flex items-center rounded-xl border border-line bg-coal/80 px-3.5 transition-all duration-200 focus-within:border-brand/70 focus-within:bg-coal focus-within:ring-2 focus-within:ring-brand/20 hover:border-zinc-600">
            <span className="mr-3 shrink-0 text-zinc-500 transition-colors group-focus-within:text-brand-light">
              <LockIcon />
            </span>
            <input
              ref={passwordRef}
              id="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className="w-full bg-transparent py-3 text-sm text-white placeholder:text-zinc-500 outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handlePasswordKeyEvent}
              onKeyUp={handlePasswordKeyEvent}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
              className="ml-2 shrink-0 rounded-lg p-1.5 text-zinc-400 transition hover:bg-char hover:text-white focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
        </div>

        {/* Remember email */}
        <div className="flex items-center justify-between pt-0.5">
          <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-zinc-400 transition hover:text-zinc-200">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded border-line bg-coal accent-brand"
            />
            Remember my email
          </label>
          <span className="text-[11px] text-zinc-500">Auto-redirects to Dashboard</span>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-[#c81424] px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(225,29,46,0.75)] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loadingTarget === "form" ? (
            <>
              <Spinner />
              <span>Signing you in…</span>
            </>
          ) : (
            <>
              <span>Sign in to workspace</span>
              <ArrowRightIcon />
            </>
          )}
        </button>
      </form>

      {/* Quick Demo Login */}
      <div className="space-y-3 border-t border-line/80 pt-5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
            One-Click Test Login
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Dummy Mode
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((acc) => {
            const isActive = loadingTarget === acc.email;
            return (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin(acc.email, acc.password)}
                className="group relative flex flex-col items-start overflow-hidden rounded-xl border border-line bg-coal/70 px-3.5 py-2.5 text-left transition-all duration-200 hover:border-brand/60 hover:bg-char disabled:opacity-55"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-white group-hover:text-brand-light">
                    {isActive && <Spinner />}
                    {acc.label}
                  </span>
                  <span className="rounded-md bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand-light">
                    {acc.role}
                  </span>
                </div>
                <span className="mt-1 w-full truncate text-[11px] text-zinc-400">
                  {acc.email}
                </span>
                <span className="text-[10px] text-zinc-500">
                  Pass: {acc.password}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
