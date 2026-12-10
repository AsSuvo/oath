export type DayKey = `${number}-${number}-${number}`;
export type HabitKind = "do" | "dont";
export type CheckInStatus = "done" | "resisted" | "failed";
export type Theme = "dark" | "light";
export type Accent = "violet" | "cyan" | "emerald";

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
  startsOn: DayKey;
  endsOn: DayKey | null;
}

export interface HabitCheckIn {
  habitId: string;
  day: DayKey;
  status: CheckInStatus;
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
  accent: Accent;
  soundEnabled: boolean;
}

export interface TrackerData {
  categories: Category[];
  sessions: Session[];
  habits: Habit[];
  checkIns: HabitCheckIn[];
  timer: ActiveTimer | null;
}
