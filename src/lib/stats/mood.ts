import { format } from "date-fns";

export type Mood = "idle" | "watching" | "happy" | "angry" | "sleepy";

export function getMood({ isTimerRunning, habitCompletion, threshold, hasSessionToday, now, angryCheckTime = "18:00", sleepyCheckTime = "16:00", missedYesterday = false }: {
  isTimerRunning: boolean;
  habitCompletion: number | null;
  threshold: number;
  hasSessionToday: boolean;
  now: Date;
  angryCheckTime?: string;
  sleepyCheckTime?: string;
  missedYesterday?: boolean;
}): Mood {
  if (isTimerRunning) return "watching";
  const time = format(now, "HH:mm");
  if (habitCompletion !== null && habitCompletion >= threshold) return "happy";
  if ((habitCompletion !== null && time >= angryCheckTime) || missedYesterday) return "angry";
  if (!hasSessionToday && time >= sleepyCheckTime) return "sleepy";
  return "idle";
}
