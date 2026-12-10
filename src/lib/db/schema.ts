import Dexie, { type Table } from "dexie";
import type {
  ActiveTimer, Category, DayKey, Habit, HabitCheckIn, Session, TrackerSettings,
} from "@/types/tracker";
import { defaultCategories } from "./defaults";

export class TrackerDatabase extends Dexie {
  categories!: Table<Category, string>;
  sessions!: Table<Session, string>;
  habits!: Table<Habit, string>;
  checkIns!: Table<HabitCheckIn, [string, DayKey]>;
  celebrations!: Table<{ day: DayKey }, DayKey>;
  habitReminders!: Table<{ habitId: string; day: DayKey }, [string, DayKey]>;
  timers!: Table<{ key: "active"; value: ActiveTimer }, "active">;
  settings!: Table<{ key: "preferences"; value: TrackerSettings }, "preferences">;

  constructor() {
    super("focus-tracker");
    this.version(1).stores({
      categories: "id",
      sessions: "id, startedAt, endedAt, categoryId",
      habits: "id",
      checkIns: "[habitId+day], day",
      timers: "key",
      settings: "key",
    });

    this.version(2).stores({ celebrations: "day" });
    this.version(3).stores({ habitReminders: "[habitId+day], day" });

    this.on("populate", (transaction) =>
      transaction.table("categories").bulkAdd(defaultCategories),
    );
  }
}
