import { TIMEZONE } from "./constants";

export const leadCode = (n: number) => `KM-${String(n).padStart(4, "0")}`;

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatINR = (v: number | null | undefined) => (v == null ? "—" : inr.format(Number(v)));

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TIMEZONE, day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  }).format(new Date(iso));
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: TIMEZONE, day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(iso));
}

/** "+91 98765 43210" style display for Indian numbers, otherwise +digits. */
export function formatPhone(p: string) {
  if (p.startsWith("91") && p.length === 12) return `+91 ${p.slice(2, 7)} ${p.slice(7)}`;
  return `+${p}`;
}

export const whatsappLink = (phone: string) => `https://wa.me/${phone}`;

/** ISO timestamp → value for <input type="datetime-local"> in IST. */
export function toISTInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (IST) → ISO timestamp. */
export function fromISTInput(v: string) {
  if (!v) return null;
  return new Date(`${v}:00+05:30`).toISOString();
}

/** IST calendar date "YYYY-MM-DD" → ISO at IST midnight (start) or next midnight (end). */
export function istDayStart(date: string) {
  return new Date(`${date}T00:00:00+05:30`).toISOString();
}
export function istDayEnd(date: string) {
  return new Date(new Date(`${date}T00:00:00+05:30`).getTime() + 86_400_000).toISOString();
}
export function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
}

export function normalizePhone(p: string) {
  let d = (p || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = "91" + d.slice(1);
  if (d.length === 10) d = "91" + d;
  return d;
}
