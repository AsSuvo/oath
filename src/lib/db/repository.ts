import { liveQuery } from "dexie";
import type { TrackerData } from "@/types/tracker";
import type {
  ActiveTimer, Category, DayKey, Habit, HabitCheckIn, HabitWindow, Session, TrackerSettings,
} from "@/types/tracker";
import { mergeSettings } from "./defaults";
import { TrackerDatabase } from "./schema";

let database: TrackerDatabase | undefined;

function getDatabase() {
  if (!database) database = new TrackerDatabase();
  return database;
}

// Components consume these asynchronous methods, keeping Dexie behind this module.
export const trackerRepository = {
  listCategories: () => getDatabase().categories.toArray(),
  async saveCategory(category: Category) {
    await getDatabase().categories.put(category);
  },

  // Use an exclusive upper bound so adjacent date ranges never share a boundary.
  listSessions: (from: Date, until: Date) =>
    getDatabase().sessions
      .where("endedAt").above(from.toISOString())
      .and((session) => session.startedAt < until.toISOString())
      .reverse().toArray(),
  async saveSession(session: Session) {
    await getDatabase().sessions.put(session);
  },
  deleteSession: (id: string) => getDatabase().sessions.delete(id),

  listHabits: () => getDatabase().habits.toArray(),
  async saveHabit(habit: Habit) {
    await getDatabase().habits.put(habit);
  },
  listCheckIns: (from: DayKey, until: DayKey) =>
    getDatabase().checkIns.where("day").between(from, until, true, false).toArray(),
  async updateHabit(id: string, update: (habit: Habit) => Habit) {
    const db = getDatabase();
    await db.transaction("rw", db.habits, async () => {
      const habit = await db.habits.get(id);
      if (!habit) throw new Error("This habit is no longer available.");
      await db.habits.put(update(habit));
    });
  },
  async startHabitComeback(id: string, comeback: HabitWindow & { target?: number }) {
    const db = getDatabase();
    await db.transaction("rw", db.habits, db.checkIns, async () => {
      const habit = await db.habits.get(id);
      if (!habit) throw new Error("This habit is no longer available.");
      await db.habits.put({ ...habit, comebacks: [...(habit.comebacks ?? []), comeback] });
      const entry = await db.checkIns.get([id, comeback.from]);
      if (entry?.amount !== undefined && comeback.target !== undefined && entry.amount >= comeback.target && entry.status === "logged") {
        await db.checkIns.put({ ...entry, status: "done" });
      }
    });
  },
  async updateCheckIn(habitId: string, day: DayKey, update: (entry: HabitCheckIn) => HabitCheckIn | null) {
    const db = getDatabase();
    await db.transaction("rw", db.checkIns, async () => {
      const key = [habitId, day] as [string, DayKey];
      const next = update(await db.checkIns.get(key) ?? { habitId, day, status: "logged" });
      if (next) await db.checkIns.put(next);
      else await db.checkIns.delete(key);
    });
  },

  async getActiveTimer(): Promise<ActiveTimer | null> {
    return (await getDatabase().timers.get("active"))?.value ?? null;
  },
  async saveActiveTimer(timer: ActiveTimer) {
    await getDatabase().timers.put({ key: "active", value: timer });
  },
  async finishTimer(session: Session, expected: ActiveTimer): Promise<boolean> {
    const db = getDatabase();
    return db.transaction("rw", db.timers, db.sessions, async () => {
      const current = await db.timers.get("active");
      if (current?.value.id !== session.id || JSON.stringify(current.value) !== JSON.stringify(expected)) return false;
      await db.sessions.add(session);
      await db.timers.delete("active");
      return true;
    });
  },

  async getSettings(): Promise<TrackerSettings> {
    const record = await getDatabase().settings.get("preferences");
    return mergeSettings(record?.value);
  },
  async updateSettings(patch: Partial<TrackerSettings>): Promise<TrackerSettings> {
    const db = getDatabase();
    return db.transaction("rw", db.settings, async () => {
      const record = await db.settings.get("preferences");
      const value = mergeSettings(record?.value, patch);
      await db.settings.put({ key: "preferences", value });
      return value;
    });
  },
};

export function observeTracker(onData: (data: TrackerData) => void, onError: (error: unknown) => void) {
  const db = getDatabase();
  const subscription = liveQuery(() => db.transaction(
    "r", [db.categories, db.sessions, db.habits, db.checkIns, db.timers], async () => {
      const [categories, sessions, habits, checkIns, timer] = await Promise.all([
        db.categories.toArray(), db.sessions.toArray(), db.habits.toArray(), db.checkIns.toArray(), db.timers.get("active"),
      ]);
      return { categories, sessions, habits, checkIns, timer: timer?.value ?? null };
    },
  )).subscribe({ next: onData, error: onError });
  return () => subscription.unsubscribe();
}

export async function addTrackerData(data: TrackerData, settings?: TrackerSettings) {
  const db = getDatabase();
  await db.transaction("rw", [db.categories, db.sessions, db.habits, db.checkIns, db.settings, db.timers], async () => {
    await db.categories.bulkPut(data.categories);
    await db.sessions.bulkPut(data.sessions);
    await db.habits.bulkPut(data.habits);
    await db.checkIns.bulkPut(data.checkIns);
    if (settings) await db.settings.put({ key: "preferences", value: settings });
    if (data.timer && !await db.timers.get("active")) await db.timers.add({ key: "active", value: data.timer });
  });
}

export function startTimer({ categoryId, note = "", targetMinutes }: Pick<ActiveTimer, "categoryId"> & Partial<Pick<ActiveTimer, "note" | "targetMinutes">>) {
  const startedAt = new Date().toISOString();
  return changeTimer(null, {
    id: crypto.randomUUID(), startedAt, runningSince: startedAt, elapsedMs: 0,
    categoryId, note: note.trim(), targetMinutes, intervals: [],
  });
}

export async function changeTimer(expected: ActiveTimer | null, next: ActiveTimer) {
  const db = getDatabase();
  await db.transaction("rw", db.timers, async () => {
    const current = (await db.timers.get("active"))?.value ?? null;
    if (JSON.stringify(current) !== JSON.stringify(expected)) throw new Error("The timer changed in another tab. Try again.");
    await db.timers.put({ key: "active", value: next });
  });
}

export async function claimCelebration(day: DayKey) {
  const db = getDatabase();
  return db.transaction("rw", db.celebrations, async () => {
    if (await db.celebrations.get(day)) return false;
    await db.celebrations.add({ day });
    return true;
  });
}

export async function claimHabitReminder(habitId: string, day: DayKey, quietSince?: DayKey) {
  const db = getDatabase();
  return db.transaction("rw", db.habitReminders, async () => {
    if (await db.habitReminders.get([habitId, day])) return false;
    if (quietSince && await db.habitReminders.where("[habitId+day]")
      .between([habitId, quietSince], [habitId, day], true, false).first()) return false;
    await db.habitReminders.add({ habitId, day });
    return true;
  });
}
