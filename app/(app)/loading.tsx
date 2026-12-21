export default function AppLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-char" />
        <div className="h-4 w-72 rounded-md bg-char/60" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl border border-line bg-coal" />
        ))}
      </div>
      <div className="h-80 rounded-xl border border-line bg-coal" />
    </div>
  );
}
