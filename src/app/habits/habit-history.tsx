"use client";

import { eachDayOfInterval, endOfMonth, format, startOfMonth } from "date-fns";
import { localDay } from "@/lib/utils/dates";
import { habitPeriod, isHabitActive, isHabitComplete, isHabitPaused, isHabitScheduled } from "@/lib/stats/habits";
import type { DayKey, Habit, HabitCheckIn } from "@/types/tracker";

export function HabitHistory({ habit, history, date, today, onSelectDate }: {
  habit: Habit; history: ReadonlyMap<DayKey, HabitCheckIn>; date: Date; today: Date;
  onSelectDate: (day: DayKey) => void;
}) {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  const days = eachDayOfInterval({ start, end });
  const todayKey = localDay(today);
  const { done, total } = habitPeriod(habit, history, start, end < today ? end : today);
  const rate = total ? Math.round(done / total * 100) + "%" : "—";

  return <details className="habit-details">
    <summary>History</summary>
    <div className="row-between habit-history-heading"><strong>{format(date, "MMMM yyyy")}</strong><span className="muted">{rate} complete</span></div>
    <div className="habit-calendar" aria-label={`${habit.name} history for ${format(date, "MMMM yyyy")}`}>
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => <span key={label} className="muted">{label}</span>)}
      {Array.from({ length: (start.getDay() + 6) % 7 }, (_, index) => <span key={index} aria-hidden="true" />)}
      {days.map((date) => {
        const key = localDay(date);
        const entry = history.get(key);
        const state = isHabitComplete(entry) ? "complete" : isHabitPaused(habit, key) ? "paused"
          : isHabitScheduled(habit, key) && key <= todayKey ? entry ? "logged" : "open" : "off";
        return <button key={key} type="button" data-status={state} disabled={key > todayKey || !isHabitActive(habit, key)}
          aria-label={`${format(date, "MMM d")}, ${state}`} onClick={() => onSelectDate(key)}>
          {date.getDate()}
        </button>;
      })}
    </div>
  </details>;
}
