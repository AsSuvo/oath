import type { Category, TrackerSettings } from "@/types/tracker";

export const defaultSettings: TrackerSettings = {
  dailyGoalMinutes: 120,
  weeklyGoalMinutes: 0,
  monthlyGoalMinutes: 0,
  goalWeekdayWeights: [1, 1, 1, 1, 1, 1, 1],
  successThreshold: 90,
  angryCheckTime: "18:00",
  sleepyCheckTime: "16:00",
  theme: "dark",
  soundEnabled: false,
  habitSystemNotifications: false,
};

export function mergeSettings(preferences?: object, changes?: Partial<TrackerSettings>): TrackerSettings {
  const settings: TrackerSettings & { accent?: unknown } = { ...defaultSettings, ...preferences, ...changes };
  delete settings.accent;
  return settings;
}

export const defaultCategories: Category[] = [
  { id: "study", name: "Study", color: "#a78bfa", archivedAt: null },
  { id: "coding", name: "Coding", color: "#55c8fb", archivedAt: null },
  { id: "project", name: "Project", color: "#f49bdf", archivedAt: null },
  { id: "reading", name: "Reading", color: "#63deb0", archivedAt: null },
];
