export type DayKey = `${number}-${number}-${number}`;
export type HabitKind = "do" | "dont";
export type CheckInStatus = "done" | "resisted" | "failed" | "logged";
export type HabitMood = "energized" | "steady" | "low";
export type HabitObstacle = "tired" | "busy" | "forgot" | "motivation";
export type HabitMeasure = "count" | "minutes";

export interface HabitWindow {
  from: DayKey;
  through: DayKey;
}
export type Theme = "dark" | "light";

export interface Category {
  id: string;
  name: string;
  color: string;
  archivedAt: string | null;
}

export interface Session {
  id: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  intervals?: { start: string; end: string }[];
  categoryId: string | null;
  note: string;
}

export interface ActiveTimer {
  id: string;
  startedAt: string;
  // The current wall-clock anchor is null while paused.
  runningSince: string | null;
  elapsedMs: number;
  targetMinutes?: number;
  intervals?: { start: string; end: string }[];
  categoryId: string | null;
  note: string;
}

export interface Habit {
  id: string;
  name: string;
  kind: HabitKind;
  weeklyTarget: number | null;
  weekdays?: number[];
  measurement?: { unit: HabitMeasure; target: number; tinyTarget?: number };
  tinyStep?: string;
  routine?: string;
  cueTime?: string;
  cueLocation?: string;
  reminder?: boolean;
  identity?: string;
  reward?: string;
  graceDays?: number;
  pauses?: HabitWindow[];
  comebacks?: (HabitWindow & { target?: number })[];
  startsOn: DayKey;
  endsOn: DayKey | null;
}

export interface HabitCheckIn {
  habitId: string;
  day: DayKey;
  status: CheckInStatus;
  amount?: number;
  note?: string;
  mood?: HabitMood;
  obstacle?: HabitObstacle;
}

export interface TrackerSettings {
  dailyGoalMinutes: number;
  weeklyGoalMinutes: number;
  monthlyGoalMinutes: number;
  goalWeekdayWeights: [number, number, number, number, number, number, number];
  successThreshold: number;
  angryCheckTime: string;
  sleepyCheckTime: string;
  theme: Theme;
  soundEnabled: boolean;
  habitSystemNotifications: boolean;
}

export interface TrackerData {
  categories: Category[];
  sessions: Session[];
  habits: Habit[];
  checkIns: HabitCheckIn[];
  timer: ActiveTimer | null;
}
