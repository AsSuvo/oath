import { eachDayOfInterval, endOfMonth, endOfWeek, isSameDay, startOfMonth, startOfWeek } from "date-fns";
import { sessionMs } from "@/lib/stats";
import { localDay } from "@/lib/utils/dates";
import type { Session, TrackerSettings } from "@/types/tracker";

export type GoalPeriod = "Week" | "Month";
const monday = { weekStartsOn: 1 } as const;

export function goalPlan(date: Date, period: GoalPeriod, settings: TrackerSettings, sessions: Session[]) {
  const total = period === "Week" ? settings.weeklyGoalMinutes : settings.monthlyGoalMinutes;
  const start = period === "Week" ? startOfWeek(date, monday) : startOfMonth(date);
  const end = period === "Week" ? endOfWeek(date, monday) : endOfMonth(date);
  const dates = eachDayOfInterval({ start, end });
  const weights = dates.map((day) => settings.goalWeekdayWeights[(day.getDay() + 6) % 7]);
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const shares = weights.map((weight) => total * weight / weightSum);
  const planned = shares.map(Math.floor);
  const remainder = total - planned.reduce((sum, minutes) => sum + minutes, 0);
  // Give spare whole minutes to the largest fractional shares, earliest day first on ties.
  const order = shares.map((share, index) => ({ index, fraction: share - planned[index] }));
  order.sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const { index } of order.slice(0, remainder)) planned[index] += 1;

  const days = dates.map((day, index) => ({
    date: day,
    key: localDay(day),
    target: planned[index],
    focused: sessions.reduce((sum, session) => sum + sessionMs(session, day), 0) / 60_000,
  }));
  return {
    period, total, days,
    focused: days.reduce((sum, day) => sum + day.focused, 0),
    today: days.find((day) => isSameDay(day.date, date))!,
  };
}

export function formatMinutes(minutes: number) {
  const whole = Math.floor(minutes);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ""}` : `${rest}m`;
}
