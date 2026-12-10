"use client";

import { useLocalDate } from "@/hooks/use-local-date";
import { completion, focusStreak, sessionMs } from "@/lib/stats";
import { localDay } from "@/lib/utils/dates";
import { useTrackerStore } from "@/store/tracker-store";
import { CountUp } from "./count-up";

export function DashboardTotal({ kind }: { kind: "focus" | "habits" | "streak" }) {
  const date = useLocalDate();
  const data = useTrackerStore((s) => s.data);
  const goal = useTrackerStore((s) => s.settings.dailyGoalMinutes);
  if (!date || !data) return <p className="muted">Loading local data…</p>;
  if (kind === "habits") {
    const result = completion(data, localDay(date));
    return result.total ? <p className="goal-value"><CountUp value={result.done} /> / {result.total}</p> : <p>No active habits today.</p>;
  }
  if (kind === "streak") return <p className="goal-value"><CountUp value={focusStreak(data, date)} suffix=" days" /></p>;
  const ms = data.sessions.reduce((sum, entry) => sum + sessionMs(entry, date), 0);
  return <p className="goal-value"><CountUp value={Math.floor(ms / 60_000)} suffix="m" /> / {goal}m</p>;
}
