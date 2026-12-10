import { addDays, eachDayOfInterval, startOfDay, startOfWeek, subDays } from "date-fns";
import { localDay } from "@/lib/utils/dates";
import type { ActiveTimer, DayKey, Habit, Session, TrackerData } from "@/types/tracker";

export const msPerHour = 3_600_000;
export const elapsed = (timer: ActiveTimer, now: number) =>
  timer.elapsedMs + (timer.runningSince ? Math.max(0, now - Date.parse(timer.runningSince)) : 0);

export function sessionMs(session: Session, day: Date) {
  const start = +startOfDay(day);
  const end = +addDays(start, 1);
  const overlap = (from: string, to: string) => Math.max(0, Math.min(end, Date.parse(to)) - Math.max(start, Date.parse(from)));
  if (session.intervals) return session.intervals.reduce((sum, block) => sum + overlap(block.start, block.end), 0);
  const wallTime = Date.parse(session.endedAt) - Date.parse(session.startedAt);
  return wallTime > 0 ? session.durationMs * overlap(session.startedAt, session.endedAt) / wallTime : 0;
}

export const isHabitActive = (habit: Habit, day: DayKey) =>
  habit.startsOn <= day && (!habit.endsOn || day < habit.endsOn);

export function completion(data: TrackerData, day: DayKey) {
  const active = data.habits.filter((habit) => isHabitActive(habit, day));
  const success = new Set(data.checkIns.filter((entry) => entry.day === day && entry.status !== "failed").map((entry) => entry.habitId));
  const done = active.filter((habit) => success.has(habit.id)).length;
  return { done, total: active.length, percent: active.length ? 100 * done / active.length : null };
}

export function aggregate(data: TrackerData, from: Date, through: Date) {
  return eachDayOfInterval({ start: from, end: through }).map((date) => {
    const categories: Record<string, number> = {};
    let milliseconds = 0;
    for (const session of data.sessions) {
      const value = sessionMs(session, date);
      const key = session.categoryId ?? "uncategorized";
      milliseconds += value;
      categories[key] = (categories[key] ?? 0) + value / msPerHour;
    }
    return { date, day: localDay(date), hours: milliseconds / msPerHour, categories, ...completion(data, localDay(date)) };
  });
}

export function habitStreak(data: TrackerData, habitId: string, today: Date) {
  const habit = data.habits.find((item) => item.id === habitId);
  const days = new Set(data.checkIns.filter((item) => item.habitId === habitId && item.status !== "failed" && item.day <= localDay(today)).map((item) => item.day));
  if (!habit || days.size === 0) return { current: 0, best: 0 };
  const weekly = habit.weeklyTarget !== null;
  const counts = new Map<string, number>();
  for (const day of days) {
    const date = new Date(day + "T12:00:00");
    const key = weekly ? localDay(startOfWeek(date, { weekStartsOn: 1 })) : day;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let current = 0;
  let best = 0;
  let run = 0;
  let previous: Date | undefined;
  for (const key of [...counts.keys()].sort()) {
    if (counts.get(key)! < (habit.weeklyTarget ?? 1)) continue;
    const date = new Date(key + "T12:00:00");
    run = previous && localDay(addDays(previous, weekly ? 7 : 1)) === key ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  const period = weekly ? startOfWeek(today, { weekStartsOn: 1 }) : today;
  if (previous && localDay(previous) >= localDay(subDays(period, weekly ? 7 : 1))) current = run;
  return { current, best };
}

export function summarize(days: ReturnType<typeof aggregate>) {
  const hours = days.reduce((sum, day) => sum + day.hours, 0);
  const best = days.reduce<(typeof days)[number] | null>((best, day) => day.hours > (best?.hours ?? 0) ? day : best, null);
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const successful = days.reduce((sum, day) => sum + day.done, 0);
  return { hours, average: hours / Math.max(days.length, 1), best, success: total ? successful / total * 100 : null };
}

export function focusStreak(data: TrackerData, today: Date) {
  let day = today;
  let length = 0;
  const hasSession = (date: Date) => data.sessions.some((session) => sessionMs(session, date) > 0);
  if (!hasSession(day)) day = subDays(day, 1);
  while (hasSession(day)) {
    length++;
    day = subDays(day, 1);
  }
  return length;
}
