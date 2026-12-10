import { elapsed } from "@/lib/stats";
import type { ActiveTimer, Category } from "@/types/tracker";

export function studyCategory(categories: Category[]) {
  return categories.find((category) => !category.archivedAt && category.name.trim().toLowerCase() === "study");
}

export function timerDeadline(timer: ActiveTimer) {
  if (!timer.targetMinutes || !timer.runningSince) return null;
  return Date.parse(timer.runningSince) + Math.max(0, timer.targetMinutes * 60_000 - timer.elapsedMs);
}

export function timerSnapshot(timer: ActiveTimer, now: number) {
  const deadline = timerDeadline(timer);
  const end = deadline === null ? now : Math.min(now, deadline);
  const endedAt = new Date(end).toISOString();
  const intervals = timer.intervals && [...timer.intervals];

  if (timer.runningSince && intervals && timer.runningSince <= endedAt) {
    intervals.push({ start: timer.runningSince, end: endedAt });
  }

  return {
    id: timer.id,
    startedAt: timer.startedAt,
    endedAt,
    durationMs: elapsed(timer, end),
    intervals,
    categoryId: timer.categoryId,
    note: timer.note,
  };
}

export function formatTimer(ms: number, countdown = false) {
  const seconds = countdown ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return parts.map((value) => String(value).padStart(2, "0")).join(":");
}

export function timerDisplay(timer: ActiveTimer, now: number) {
  const duration = elapsed(timer, now);
  return timer.targetMinutes ? Math.max(0, timer.targetMinutes * 60_000 - duration) : duration;
}
