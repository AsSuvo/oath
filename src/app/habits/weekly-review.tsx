"use client";

import { addDays, format, startOfWeek, subDays } from "date-fns";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { ProgressBar, useAction } from "@/components/ui/tracker-controls";
import { habitHistory, habitPeriod, obstacles } from "@/lib/stats/habits";
import { localDay } from "@/lib/utils/dates";
import type { HabitObstacle, TrackerData } from "@/types/tracker";

export function WeeklyReview({ data, today }: { data: TrackerData; today: Date }) {
  const action = useAction();
  const end = subDays(startOfWeek(today, { weekStartsOn: 1 }), 1);
  const start = subDays(end, 6);
  const results = data.habits.map((habit) => ({
    habit, ...habitPeriod(habit, habitHistory(data, habit, localDay(end)), start, end),
  })).filter((entry) => entry.total > 0);
  const totals = results.reduce((sum, entry) => ({ done: sum.done + entry.done, total: sum.total + entry.total }), { done: 0, total: 0 });
  const missed = totals.total - totals.done;
  const labels = Object.keys(obstacles) as HabitObstacle[];
  const patterns = labels.map((key) => ({
    key, count: data.checkIns.filter((entry) => entry.day >= localDay(start) && entry.day < localDay(addDays(end, 1)) && entry.obstacle === key).length,
  })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count);
  const mostCommon = patterns[0]?.key;
  const suggestion = mostCommon ? obstacles[mostCommon].suggestion : missed > 0
    ? "Choose one habit to make smaller or pair with an existing routine."
    : "Keep a cue that worked and repeat it next week.";
  const range = `${format(start, "MMM d")} – ${format(end, "MMM d")}`;

  return <section className="surface-card tracker-card weekly-review" aria-labelledby="weekly-review-heading">
    <div className="row-between">
      <h2 id="weekly-review-heading"><CalendarDays size={18} aria-hidden="true" /> Weekly review</h2>
      <span className="muted">{range}</span>
    </div>
    {totals.total === 0 ? <p className="muted">Your first review will appear after a completed calendar week with scheduled habits.</p> : <>
      <p className="review-summary"><strong>{totals.done}/{totals.total}</strong> check-ins completed <span className="muted">· {missed} missed</span></p>
      <ProgressBar value={totals.done / totals.total} label="Last week’s completion"
        valueText={`${totals.done} of ${totals.total} check-ins completed`} />
      <ul className="review-habits">
        {results.map(({ habit, done, total }) => <li key={habit.id}><span>{habit.name}</span><strong>{done}/{total}</strong></li>)}
      </ul>
      {patterns.length > 0 && <p className="muted">What got in the way · {patterns.map(({ key, count }) => `${obstacles[key].label} (${count})`).join(" · ")}</p>}
      <p className="habit-nudge">{suggestion}</p>
      <button type="button" disabled={action.busy} onClick={() => void action.run(
        () => navigator.clipboard.writeText(`Oath weekly review (${range}): ${totals.done}/${totals.total} check-ins completed.`),
        "Summary copied."
      )}>Copy summary <ArrowUpRight size={14} aria-hidden="true" /></button>
    </>}
  </section>;
}
