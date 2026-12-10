"use client";

import { useLocalDate } from "@/hooks/use-local-date";
import { completion, focusStreak } from "@/lib/stats";
import { localDay } from "@/lib/utils/dates";
import { useTrackerStore } from "@/store/tracker-store";
import { CountUp } from "./count-up";

export function DashboardTotal({ kind }: { kind: "habits" | "streak" }) {
  const date = useLocalDate();
  const data = useTrackerStore((s) => s.data);
  if (!date || !data) return <p className="muted">Loading local data…</p>;
  if (kind === "habits") {
    const result = completion(data, localDay(date));
    return result.total ? <p className="goal-value"><CountUp value={result.done} /> / {result.total}</p> : <p>No active habits today.</p>;
  }
  const streak = focusStreak(data, date);
  return <p className="goal-value"><CountUp value={streak} suffix={streak === 1 ? " day" : " days"} /></p>;
}
