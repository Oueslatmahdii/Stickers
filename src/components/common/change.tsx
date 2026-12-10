import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cx } from "./ui";
import { direction, fmtChange, fmtPercent } from "@/lib/utils/format";

/** Colored change text. Uses an arrow + sign, not color alone (color-blind friendly). */
export function ChangeText({
  change,
  percent,
  className,
  showArrow = true,
}: {
  change?: number | null;
  percent: number | null | undefined;
  className?: string;
  showArrow?: boolean;
}) {
  const dir = direction(percent ?? change);
  if (percent == null && change == null) {
    return <span className={cx("num font-medium text-muted", className)}>—</span>;
  }
  const Icon = dir === "up" ? ArrowUpRight : dir === "down" ? ArrowDownRight : Minus;
  return (
    <span
      className={cx(
        "num inline-flex items-center gap-0.5 font-medium",
        dir === "up" && "text-up",
        dir === "down" && "text-down",
        dir === "flat" && "text-muted",
        className,
      )}
    >
      {showArrow && percent != null && <Icon className="size-[1.05em] shrink-0" aria-hidden />}
      {change !== undefined && <span>{fmtChange(change)}</span>}
      {change !== undefined && percent != null && <span className="opacity-60">·</span>}
      <span>{fmtPercent(percent)}</span>
    </span>
  );
}

export function ChangePill({ percent, className }: { percent: number | null | undefined; className?: string }) {
  const dir = direction(percent);
  return (
    <span
      className={cx(
        "num inline-flex min-w-[4.5rem] items-center justify-center rounded-md px-1.5 py-0.5 text-[13px] font-semibold",
        dir === "up" && "bg-up-soft text-up",
        dir === "down" && "bg-down-soft text-down",
        dir === "flat" && "bg-surface-2 text-muted",
        className,
      )}
    >
      {fmtPercent(percent)}
    </span>
  );
}
