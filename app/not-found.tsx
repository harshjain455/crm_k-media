import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3">
      <p className="text-sm text-mute">Page not found</p>
      <Link href="/dashboard" className="btn-ghost">Back to dashboard</Link>
    </main>
  );
}
