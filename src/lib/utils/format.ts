/** Display formatting. Missing values always render as an em dash, never as 0. */

export const DASH = "—";

const cache = new Map<string, Intl.NumberFormat>();
function nf(opts: Intl.NumberFormatOptions) {
  const k = JSON.stringify(opts);
  let f = cache.get(k);
  if (!f) {
    f = new Intl.NumberFormat("en-US", opts);
    cache.set(k, f);
  }
  return f;
}

export function fmtPrice(v: number | null | undefined, currency = "USD") {
  if (v == null) return DASH;
  const digits = Math.abs(v) < 1 ? 4 : 2;
  try {
    return nf({ style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: digits }).format(v);
  } catch {
    return nf({ minimumFractionDigits: 2, maximumFractionDigits: digits }).format(v);
  }
}

export function fmtNumber(v: number | null | undefined, digits = 2) {
  if (v == null) return DASH;
  return nf({ minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

export function fmtChange(v: number | null | undefined, digits = 2) {
  if (v == null) return DASH;
  const s = nf({ minimumFractionDigits: digits, maximumFractionDigits: Math.abs(v) < 1 ? 4 : digits }).format(Math.abs(v));
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${s}`;
}

export function fmtPercent(v: number | null | undefined, digits = 2, signed = true) {
  if (v == null) return DASH;
  const s = nf({ minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(v));
  if (!signed) return `${v < 0 ? "−" : ""}${s}%`;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${s}%`;
}

/** 1234567 → "1.23M" */
export function fmtCompact(v: number | null | undefined, digits = 2) {
  if (v == null) return DASH;
  return nf({ notation: "compact", maximumFractionDigits: digits }).format(v);
}

export function fmtMoneyCompact(v: number | null | undefined) {
  if (v == null) return DASH;
  return `$${fmtCompact(v)}`;
}

export function fmtDateTime(ms: number | null | undefined, opts?: { timeZone?: string }) {
  if (ms == null) return DASH;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: opts?.timeZone,
    timeZoneName: opts?.timeZone ? "short" : undefined,
  }).format(ms);
}

export function fmtRelative(ms: number | null | undefined, now = Date.now()) {
  if (ms == null) return DASH;
  const s = Math.round((now - ms) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(ms);
}

export function direction(v: number | null | undefined): "up" | "down" | "flat" {
  if (v == null || v === 0) return "flat";
  return v > 0 ? "up" : "down";
}
