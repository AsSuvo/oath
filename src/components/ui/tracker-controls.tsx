"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";

export function useClock() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const interval = window.setInterval(refresh, 1000);
    return () => window.clearInterval(interval);
  }, []);
  return now;
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await action();
      if (success) toast.success(success);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t save your changes.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

export function Heading({ title, children }: { title: string; children: ReactNode }) {
  return <header className="page-heading"><h1>{title}</h1><p>{children}</p></header>;
}

export function ProgressBar({ value, label, valueText }: { value: number; label: string; valueText: string }) {
  const reduced = useReducedMotion();
  const percent = Math.min(100, Math.max(0, value * 100));
  return (
    <div className="goal-track" role="progressbar" aria-label={label} aria-valuenow={Math.floor(percent)} aria-valuetext={valueText}>
      <motion.div initial={reduced ? false : { width: "0%" }} animate={{ width: `${percent}%` }}
        transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }} />
    </div>
  );
}

export function Ring({ value, children }: { value: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const progress = Math.min(1, Math.max(0, value));
  return <div className="goal-ring">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="51" fill="none" stroke="var(--line)" strokeWidth="8" />
      <motion.circle cx="60" cy="60" r="51" fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round"
        transform="rotate(-90 60 60)" initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: progress, opacity: progress > 0 ? 1 : 0 }}
        transition={{ duration: reduced ? 0 : 0.65, ease: "easeOut" }} />
    </svg>
    <div>{children}</div>
  </div>;
}
