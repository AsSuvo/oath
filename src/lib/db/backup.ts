import { addDays, setHours, subDays } from "date-fns";
import { mergeSettings } from "./defaults";
import { localDay } from "@/lib/utils/dates";
import type { Habit, HabitCheckIn, Session, TrackerData, TrackerSettings } from "@/types/tracker";

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const str = (v: unknown): v is string => typeof v === "string";
const date = (v: unknown): v is string => str(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;
const day = (v: unknown): v is string => str(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
const time = (v: unknown) => str(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const color = (v: unknown) => str(v) && /^#[\da-f]{6}$/i.test(v);
const number = (v: unknown, min: number, max = Number.MAX_SAFE_INTEGER): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const nullableString = (v: unknown) => v === null || str(v);
const list = (v: unknown, predicate: (record: Record<string, unknown>) => boolean) =>
  Array.isArray(v) && v.every((item) => object(item) && predicate(item));
const intervals = (v: unknown) => v === undefined || list(v, (x) => date(x.start) && date(x.end) && x.start <= x.end);

const optionalText = (v: unknown) => v === undefined || str(v);
const integer = (v: unknown, min: number, max: number) => number(v, min, max) && Number.isInteger(v);
const habitWindow = (v: Record<string, unknown>) => day(v.from) && day(v.through) && v.from <= v.through;

function validHabit(x: Record<string, unknown>) {
  return str(x.id) && str(x.name) && (x.kind === "do" || x.kind === "dont") &&
    (x.weeklyTarget === null || integer(x.weeklyTarget, 1, 7)) &&
    day(x.startsOn) && (x.endsOn === null || day(x.endsOn) && x.endsOn > x.startsOn) &&
    (x.weekdays === undefined || x.weeklyTarget === null && Array.isArray(x.weekdays) &&
      x.weekdays.length > 0 && new Set(x.weekdays).size === x.weekdays.length && x.weekdays.every((item) => integer(item, 0, 6))) &&
    (x.measurement === undefined || x.kind === "do" && object(x.measurement) &&
      (x.measurement.unit === "count" || x.measurement.unit === "minutes") && number(x.measurement.target, 1, 1_000_000) &&
      (x.measurement.tinyTarget === undefined || number(x.measurement.tinyTarget, 1, x.measurement.target))) &&
    [x.tinyStep, x.routine, x.cueLocation, x.identity, x.reward].every(optionalText) &&
    (x.cueTime === undefined || time(x.cueTime)) && (x.reminder === undefined || typeof x.reminder === "boolean") &&
    (x.graceDays === undefined || integer(x.graceDays, 0, 3)) &&
    (x.pauses === undefined || list(x.pauses, habitWindow)) &&
    (x.comebacks === undefined || list(x.comebacks, (entry) => habitWindow(entry) &&
      (entry.target === undefined || number(entry.target, 1, 1_000_000))));
}

function validCheckIn(x: Record<string, unknown>) {
  return str(x.habitId) && day(x.day) && ["done", "resisted", "failed", "logged"].some((status) => status === x.status) &&
    (x.amount === undefined || number(x.amount, 0, 1_000_000)) && optionalText(x.note) &&
    (x.mood === undefined || ["energized", "steady", "low"].some((mood) => mood === x.mood)) &&
    (x.obstacle === undefined || ["tired", "busy", "forgot", "motivation"].some((reason) => reason === x.obstacle));
}

export function parseBackup(text: string): { data: TrackerData; settings: TrackerSettings } {
  const payload: unknown = JSON.parse(text);
  if (!object(payload) || payload.version !== 1 || !object(payload.data) || !object(payload.settings)) throw Error("Choose a Oath JSON backup.");
  const { data } = payload;
  const settings = mergeSettings(payload.settings);
  const valid =
    list(data.categories, (x) => str(x.id) && str(x.name) && color(x.color) && (x.archivedAt === null || date(x.archivedAt))) &&
    list(data.sessions, (x) => str(x.id) && date(x.startedAt) && date(x.endedAt) && x.startedAt <= x.endedAt && number(x.durationMs, 0) &&
      x.durationMs <= Date.parse(x.endedAt) - Date.parse(x.startedAt) && nullableString(x.categoryId) && str(x.note) && intervals(x.intervals)) &&
    list(data.habits, validHabit) && list(data.checkIns, validCheckIn) &&
    (data.timer === null || object(data.timer) && str(data.timer.id) && date(data.timer.startedAt) &&
      (data.timer.runningSince === null || date(data.timer.runningSince)) && number(data.timer.elapsedMs, 0) &&
      str(data.timer.note) && nullableString(data.timer.categoryId) && intervals(data.timer.intervals) &&
      (data.timer.targetMinutes === undefined || Number.isInteger(data.timer.targetMinutes) && number(data.timer.targetMinutes, 1, 180) &&
        data.timer.elapsedMs <= data.timer.targetMinutes * 60_000)) &&
    number(settings.dailyGoalMinutes, 1, 1440) && number(settings.successThreshold, 1, 100) &&
    Number.isInteger(settings.weeklyGoalMinutes) && number(settings.weeklyGoalMinutes, 0, 10_080) &&
    Number.isInteger(settings.monthlyGoalMinutes) && number(settings.monthlyGoalMinutes, 0, 44_640) &&
    Array.isArray(settings.goalWeekdayWeights) && settings.goalWeekdayWeights.length === 7 &&
    settings.goalWeekdayWeights.every((v) => Number.isInteger(v) && number(v, 0, 10)) && settings.goalWeekdayWeights.some((v) => v > 0) &&
    time(settings.angryCheckTime) && time(settings.sleepyCheckTime) && typeof settings.soundEnabled === "boolean" &&
    typeof settings.habitSystemNotifications === "boolean" &&
    (settings.theme === "dark" || settings.theme === "light");
  if (!valid) throw Error("This backup has invalid records.");
  return { data: data as unknown as TrackerData, settings };
}

export function demoData(today: Date): TrackerData {
  const first = subDays(today, 27);
  const habits: Habit[] = [
    { id: "demo-walk", name: "Walk for 20 minutes", kind: "do", startsOn: localDay(first), endsOn: null, weeklyTarget: 5 },
    { id: "demo-scroll", name: "Skip social media before noon", kind: "dont", startsOn: localDay(first), endsOn: null, weeklyTarget: null },
  ];
  const sessions: Session[] = [];
  const checkIns: HabitCheckIn[] = [];
  const categories = [
    { id: "demo-study", name: "Demo study", color: "#9f82ff", archivedAt: null },
    { id: "demo-coding", name: "Demo coding", color: "#37bae5", archivedAt: null },
  ];
  for (let i = 0; i < 27; i++) {
    const date = addDays(first, i);
    const day = localDay(date);
    if (i % 5 !== 0) checkIns.push({ habitId: habits[0].id, day, status: "done" });
    checkIns.push({ habitId: habits[1].id, day, status: i % 4 === 0 ? "failed" : "resisted" });
    if (i % 6 === 0) continue;
    categories.forEach((category, index) => {
      const start = setHours(date, 9 + index * 5);
      const durationMs = (25 + (i * (13 + index) % 92)) * 60_000;
      sessions.push({ id: `demo-session-${day}-${index}`, startedAt: start.toISOString(), endedAt: new Date(+start + durationMs).toISOString(),
        durationMs, categoryId: category.id, note: "Demo session" });
    });
  }
  return { categories, habits, sessions, checkIns, timer: null };
}
