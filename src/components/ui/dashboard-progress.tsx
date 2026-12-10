"use client";

import { format, subDays } from "date-fns";
import { ArrowUpRight, ChartNoAxesColumnIncreasing, Target } from "lucide-react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ProgressBar } from "./tracker-controls";
import { useLocalDate } from "@/hooks/use-local-date";
import { aggregate } from "@/lib/stats";
import { formatMinutes } from "@/lib/stats/goals";
import { useTrackerStore } from "@/store/tracker-store";

export function DashboardProgress() {
  const today = useLocalDate();
  const reduced = useReducedMotion();
  const data = useTrackerStore((state) => state.data);
  const goal = useTrackerStore((state) => state.settings.dailyGoalMinutes);
  const days = data && today ? aggregate(data, subDays(today, 6), today) : [];
  const minutes = days.map((day) => day.hours * 60);
  const total = minutes.reduce((sum, time) => sum + time, 0);
  const max = Math.max(1, ...minutes);
  const focused = minutes.at(-1) ?? 0;
  const completion = Math.min(100, Math.floor(100 * focused / goal));

  return (
    <div className="dashboard-progress">
      <section className="surface-card tracker-card focus-history" aria-labelledby="focus-history-heading">
        <div className="row-between">
          <h2 id="focus-history-heading"><ChartNoAxesColumnIncreasing size={18} aria-hidden="true" /> Focus over the last 7 days</h2>
          <Link className="text-link dashboard-detail" href="/stats">View stats <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
        {days.length > 0 ? (
          <>
            <p className="dashboard-metric">{formatMinutes(total)} <span>logged</span></p>
            <ul className="focus-history-chart" aria-label="Logged focus by day">
              {days.map((day, index) => {
                const isToday = index === days.length - 1;
                const time = minutes[index];
                const label = `${format(day.date, "EEEE, MMM d")}: ${formatMinutes(time)} focused`;

                return <li className="focus-history-day" key={day.day} data-today={isToday || undefined} title={label}>
                  <span className="sr-only">{label}</span>
                  <span className="focus-history-column" aria-hidden="true">
                    <motion.span className="focus-history-bar" initial={reduced ? false : { height: "0%" }}
                      animate={{ height: `${100 * time / max}%` }}
                      transition={{ duration: reduced ? 0 : 0.5, delay: reduced || !time ? 0 : index * 0.025, ease: "easeOut" }} />
                  </span>
                  <span className="focus-history-label" aria-hidden="true">{format(day.date, "EEE")}</span>
                  <span className="focus-history-time" aria-hidden="true">{Math.floor(time)}m</span>
                </li>;
              })}
            </ul>
          </>
        ) : <p className="muted">Loading focus history…</p>}
      </section>
      <section className="surface-card tracker-card daily-progress" aria-labelledby="daily-progress-heading">
        <div className="row-between">
          <h2 id="daily-progress-heading"><Target size={18} aria-hidden="true" /> Today’s focus goal</h2>
          <Link className="text-link dashboard-detail" href="/settings#focus-goals">Edit goal <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
        {days.length > 0 ? (
          <div className="daily-progress-metrics">
            <p className="dashboard-metric">{formatMinutes(focused)} <span>of {formatMinutes(goal)}</span></p>
            <div className="daily-progress-meter">
              <ProgressBar value={focused / goal} label="Today’s focus goal"
                valueText={`${formatMinutes(focused)} focused of ${formatMinutes(goal)} planned`} />
              <span aria-hidden="true">{completion}%</span>
            </div>
            <p className="muted">{focused >= goal ? "Daily goal reached" : `${formatMinutes(Math.ceil(goal - focused))} left to reach your goal`}</p>
          </div>
        ) : <p className="muted">Loading daily progress…</p>}
      </section>
    </div>
  );
}
