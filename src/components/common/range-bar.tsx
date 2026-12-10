import { fmtNumber } from "@/lib/utils/format";

/** Low ——●—— High, showing where the current price sits within a range. */
export function RangeBar({
  low,
  high,
  value,
  compact,
}: {
  low: number | null;
  high: number | null;
  value: number | null;
  compact?: boolean;
}) {
  if (low == null || high == null || value == null || high <= low) {
    return <span className="text-subtle">—</span>;
  }
  const pct = Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100));
  return (
    <div className={compact ? "w-28" : "w-full"} title={`Low ${fmtNumber(low)} · High ${fmtNumber(high)}`}>
      <div className="relative h-1.5 rounded-full bg-surface-3">
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent/30" style={{ width: `${pct}%` }} />
        <div
          className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="num mt-1 flex justify-between text-[10px] text-subtle">
        <span>{fmtNumber(low)}</span>
        <span>{fmtNumber(high)}</span>
      </div>
    </div>
  );
}
