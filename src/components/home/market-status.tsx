"use client";

import { useMarketStatus } from "@/lib/client/api";
import { cx } from "@/components/common/ui";

const SESSION_LABEL: Record<string, string> = {
  "pre-market": "Pre-market",
  regular: "Market open",
  "post-market": "After hours",
};

/** Live market status pill. Regular hours: 9:30 AM – 4:00 PM ET, Mon–Fri. */
export function MarketStatusPill({ className }: { className?: string }) {
  const { data, isError } = useMarketStatus();
  const s = data?.data;

  if (isError && !s) {
    return (
      <span className={cx("inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-muted", className)}>
        Market status unavailable
      </span>
    );
  }
  if (!s) {
    return <span className={cx("inline-flex h-6 w-28 animate-pulse rounded-full bg-surface-2", className)} />;
  }

  const label = s.holiday
    ? `Closed · ${s.holiday}`
    : s.isOpen
      ? (SESSION_LABEL[s.session ?? "regular"] ?? "Market open")
      : s.session && SESSION_LABEL[s.session]
        ? SESSION_LABEL[s.session]
        : "Market closed";
  const live = s.isOpen && s.session === "regular";
  const extended = s.session === "pre-market" || s.session === "post-market";

  return (
    <span
      title="US regular hours: 9:30 AM – 4:00 PM ET, Monday–Friday"
      className={cx(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium",
        live ? "bg-up-soft text-up" : extended ? "bg-warn-soft text-warn" : "bg-surface-2 text-muted",
        className,
      )}
    >
      <span className="relative flex size-2">
        {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-up opacity-60" />}
        <span className={cx("relative inline-flex size-2 rounded-full", live ? "bg-up" : extended ? "bg-warn" : "bg-subtle")} />
      </span>
      {label}
    </span>
  );
}
