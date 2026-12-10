import { addDays, eachDayOfInterval, endOfWeek, startOfWeek, subDays } from "date-fns";
import { localDay } from "@/lib/utils/dates";
import type { DayKey, Habit, HabitCheckIn, HabitObstacle, TrackerData } from "@/types/tracker";

const monday = { weekStartsOn: 1 } as const;
export const milestones = [7, 21, 30, 100, 200, 365];
export const obstacles: Record<HabitObstacle, { label: string; suggestion: string }> = {
  tired: { label: "Low energy", suggestion: "Try the smallest version on low-energy days." },
  busy: { label: "Busy", suggestion: "Try a shorter version at a quieter time of day." },
  forgot: { label: "Forgot", suggestion: "Attach it to a routine you already do." },
  motivation: { label: "Low motivation", suggestion: "Reconnect it to the person you want to become." },
};

export function dayDate(day: DayKey) {
  return new Date(day + "T12:00:00");
}

export function isHabitActive(habit: Habit, day: DayKey) {
  return habit.startsOn <= day && (!habit.endsOn || day < habit.endsOn);
}

export function isHabitPaused(habit: Habit, day: DayKey) {
  return habit.pauses?.some(({ from, through }) => from <= day && day <= through) ?? false;
}

export function isHabitScheduled(habit: Habit, day: DayKey) {
  return isHabitActive(habit, day) && !isHabitPaused(habit, day) &&
    (!habit.weekdays?.length || habit.weekdays.includes((dayDate(day).getDay() + 6) % 7));
}

export function habitComeback(habit: Habit, day: DayKey) {
  return habit.comebacks?.findLast(({ from, through }) => from <= day && day <= through);
}

export function habitTarget(habit: Habit, day: DayKey) {
  return habitComeback(habit, day)?.target ?? habit.measurement?.target;
}

export function isHabitComplete(entry: HabitCheckIn | undefined) {
  return entry?.status === "done" || entry?.status === "resisted";
}

export function completion(data: TrackerData, day: DayKey) {
  const entries = new Map(data.checkIns.filter((entry) => entry.day === day).map((entry) => [entry.habitId, entry]));
  const habits = data.habits.filter((habit) => {
    const entry = entries.get(habit.id);
    return isHabitActive(habit, day) && (isHabitComplete(entry) || isHabitScheduled(habit, day) && (!habit.weeklyTarget || !!entry));
  });
  const done = habits.filter((habit) => isHabitComplete(entries.get(habit.id))).length;
  return { done, total: habits.length, percent: habits.length ? 100 * done / habits.length : null };
}

function datesBetween(from: Date, through: Date) {
  return eachDayOfInterval({ start: from, end: through }).map(localDay);
}

export function habitHistory(data: TrackerData, habit: Habit, through: DayKey) {
  const history = new Map<DayKey, HabitCheckIn>();
  for (const entry of data.checkIns) {
    if (entry.habitId === habit.id && entry.day <= through && isHabitActive(habit, entry.day)) history.set(entry.day, entry);
  }
  return history;
}

export function habitPeriod(habit: Habit, history: ReadonlyMap<DayKey, HabitCheckIn>, from: Date, through: Date) {
  const scheduled = datesBetween(from, through).filter((day) => isHabitScheduled(habit, day) || isHabitComplete(history.get(day)));
  const recorded = scheduled.filter((day) => isHabitComplete(history.get(day)));
  if (!habit.weeklyTarget) return { done: recorded.length, total: scheduled.length };

  const weeks = new Map<DayKey, { done: number; total: number }>();
  for (const day of scheduled) {
    const key = localDay(startOfWeek(dayDate(day), monday));
    const week = weeks.get(key) ?? { done: 0, total: 0 };
    week.total++;
    if (isHabitComplete(history.get(day))) week.done++;
    weeks.set(key, week);
  }
  const result = { done: 0, total: 0 };
  for (const week of weeks.values()) {
    const target = Math.min(week.total, habit.weeklyTarget);
    result.done += Math.min(week.done, target);
    result.total += target;
  }
  return result;
}

export function habitRange(data: TrackerData, from: Date, through: Date) {
  const total = { done: 0, total: 0 };
  for (const habit of data.habits) {
    const period = habitPeriod(habit, habitHistory(data, habit, localDay(through)), from, through);
    total.done += period.done;
    total.total += period.total;
  }
  return total;
}

export function streakSummary(habit: Habit, history: ReadonlyMap<DayKey, HabitCheckIn>, today: Date) {
  const todayKey = localDay(today);
  const completed = [...history].filter(([day, entry]) => day <= todayKey && isHabitComplete(entry)).map(([day]) => day).sort();
  let current = 0;
  let best = 0;
  const grace = habit.graceDays ?? 0;
  const first = completed[0];
  if (!first) return { current, best, total: 0 };

  if (habit.weeklyTarget) {
    const currentWeek = localDay(startOfWeek(today, monday));
    for (let week = startOfWeek(dayDate(first), monday); week <= today; week = addDays(week, 7)) {
      const weekKey = localDay(week);
      const days = datesBetween(week, endOfWeek(week, monday)).filter((day) => isHabitScheduled(habit, day) || isHabitComplete(history.get(day)));
      const target = Math.min(habit.weeklyTarget, days.length);
      const done = days.filter((day) => day <= todayKey && isHabitComplete(history.get(day))).length;
      if (!target) continue;
      if (done >= target) current++;
      else if (weekKey < currentWeek && !(done > 0 && target - done <= grace)) current = 0;
      best = Math.max(best, current);
    }
    return { current, best, total: completed.length };
  }

  let weekUsed = 0;
  let weekKey: DayKey | undefined;
  for (const day of datesBetween(dayDate(first), today)) {
    if (!isHabitScheduled(habit, day) && !isHabitComplete(history.get(day))) continue;
    const week = localDay(startOfWeek(dayDate(day), monday));
    if (week !== weekKey) {
      weekUsed = 0;
      weekKey = week;
    }
    if (isHabitComplete(history.get(day))) current++;
    else if (day < todayKey && current > 0) {
      if (weekUsed < grace) weekUsed++;
      else current = 0;
    }
    best = Math.max(best, current);
  }
  return { current, best, total: completed.length };
}

export function recentMisses(habit: Habit, history: ReadonlyMap<DayKey, HabitCheckIn>, today: Date) {
  if (habit.weeklyTarget) return 0;
  const recent = datesBetween(subDays(today, 7), subDays(today, 1)).filter((day) => isHabitScheduled(habit, day)).reverse();
  const lastDone = recent.findIndex((day) => isHabitComplete(history.get(day)));
  return lastDone < 0 ? recent.length : lastDone;
}
