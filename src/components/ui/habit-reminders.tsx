"use client";

import { useEffect } from "react";
import { addDays, format, startOfWeek, subDays } from "date-fns";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useClock } from "@/components/ui/tracker-controls";
import { claimHabitReminder } from "@/lib/db/repository";
import { dayDate, habitHistory, habitPeriod, isHabitComplete, isHabitScheduled, recentMisses } from "@/lib/stats/habits";
import { localDay } from "@/lib/utils/dates";
import { useTrackerStore } from "@/store/tracker-store";

function minutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return 60 * hour + minute;
}

export function HabitReminders() {
  const router = useRouter();
  const data = useTrackerStore((state) => state.data);
  const allowSystem = useTrackerStore((state) => state.settings.habitSystemNotifications);
  const now = useClock();
  const date = now === null ? null : new Date(now);
  const day = date && localDay(date);
  const minute = date && minutes(format(date, "HH:mm"));

  useEffect(() => {
    if (!data || !day || minute === null) return;
    for (const habit of data.habits) {
      if (!habit.reminder || !habit.cueTime || !isHabitScheduled(habit, day)) continue;
      const elapsed = minute - minutes(habit.cueTime);
      if (elapsed < 0 || elapsed >= 15) continue;
      const history = habitHistory(data, habit, day);
      if (isHabitComplete(history.get(day))) continue;
      const today = dayDate(day);
      if (habit.weeklyTarget) {
        const week = startOfWeek(today, { weekStartsOn: 1 });
        const { done, total } = habitPeriod(habit, history, week, addDays(week, 6));
        if (done >= total) continue;
      }

      const comeback = recentMisses(habit, history, today) >= 2;
      const quietSince = comeback ? localDay(subDays(today, 2)) : undefined;
      void claimHabitReminder(habit.id, day, quietSince).then((claimed) => {
        if (!claimed) return;
        const title = comeback ? "Ready for a small comeback?" : "Habit reminder";
        if (allowSystem && document.hidden && "Notification" in window && Notification.permission === "granted") {
          try {
            const notification = new Notification(title, {
              body: "Open Oath to see your check-in.", icon: "/icon.svg", tag: `oath-${habit.id}-${day}`,
            });
            notification.onclick = () => { window.focus(); router.push("/habits"); notification.close(); };
            return;
          } catch {
            // Some browsers only support notifications from a service worker.
          }
        }
        toast.message(title, {
          description: <><span>{habit.name}</span> · <Link href="/habits">Check in</Link></>,
        });
      }).catch(() => {});
    }
  }, [allowSystem, data, day, minute, router]);

  return null;
}
