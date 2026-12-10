"use client";

import { CheckCircle2, Info, X } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

interface Toast {
  id: number;
  message: string;
  tone: "success" | "info";
  link?: { href: string; label: string };
  undo?: () => void;
}

type Push = (t: Omit<Toast, "id">) => void;
const Ctx = createContext<Push>(() => {});

export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const id = useRef(0);

  const dismiss = useCallback((tid: number) => setToasts((t) => t.filter((x) => x.id !== tid)), []);

  const push = useCallback<Push>(
    (t) => {
      const tid = ++id.current;
      setToasts((list) => [...list.slice(-2), { ...t, id: tid }]);
      setTimeout(() => dismiss(tid), 4500);
    },
    [dismiss],
  );

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-pop pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm shadow-pop"
          >
            {t.tone === "success" ? (
              <CheckCircle2 className="size-4 shrink-0 text-up" aria-hidden />
            ) : (
              <Info className="size-4 shrink-0 text-accent" aria-hidden />
            )}
            <span className="min-w-0 flex-1 text-fg">{t.message}</span>
            {t.undo && (
              <button
                className="font-medium text-accent hover:underline"
                onClick={() => {
                  t.undo!();
                  dismiss(t.id);
                }}
              >
                Undo
              </button>
            )}
            {t.link && (
              <Link href={t.link.href} className="font-medium whitespace-nowrap text-accent hover:underline" onClick={() => dismiss(t.id)}>
                {t.link.label}
              </Link>
            )}
            <button aria-label="Dismiss" className="text-subtle hover:text-fg" onClick={() => dismiss(t.id)}>
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
