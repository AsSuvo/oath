import { addDays, eachDayOfInterval, startOfDay, subDays } from "date-fns";
import { completion } from "./habits";
export { completion } from "./habits";
import { localDay } from "@/lib/utils/dates";
import type { ActiveTimer, Session, TrackerData } from "@/types/tracker";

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
