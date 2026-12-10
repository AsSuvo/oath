"use client";

import { useEffect, useState } from "react";
import { addDays, startOfDay } from "date-fns";

export function useLocalDate() {
  const [date, setDate] = useState<Date | null>(null);

  useEffect(() => {
    let nextRefresh: number;

    function refresh() {
      window.clearTimeout(nextRefresh);
      const now = new Date();
      const currentDay = startOfDay(now);
      setDate((previous) => previous?.getTime() === currentDay.getTime() ? previous : currentDay);
      const untilMidnight = addDays(currentDay, 1).getTime() - now.getTime();
      nextRefresh = window.setTimeout(refresh, Math.min(untilMidnight, 60_000));
    }

    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(nextRefresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return date;
}
