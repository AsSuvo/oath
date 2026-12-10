"use client";

import { useState } from "react";
import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subDays, subMonths } from "date-fns";
import { ArrowDown, ArrowUp } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Heading } from "@/components/ui/tracker-controls";
import { useLocalDate } from "@/hooks/use-local-date";
import { GoalProgress } from "@/components/ui/goal-progress";
import { CountUp } from "@/components/ui/count-up";
import { habitRange } from "@/lib/stats/habits";
import { aggregate, focusStreak, summarize } from "@/lib/stats";
import { useTrackerStore } from "@/store/tracker-store";

type Period = "Today" | "Week" | "Month";
const week = { weekStartsOn: 1 } as const;

function Heatmap({ days, max, metric, title }: {
  days: ReturnType<typeof aggregate>; max: number; metric: "hours" | "percent"; title: string;
}) {
  const offset = (days[0].date.getDay() + 6) % 7;
  return <section className="surface-card tracker-card">
    <h2>{title}</h2>
    <div className="heatmap">
      {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((label) => <span className="muted" key={label}>{label}</span>)}
      {Array.from({ length: offset }, (_, i) => <span key={i} />)}
      {days.map((day) => {
        const value = day[metric];
        const intensity = value ? 10 + 36 * value / max : 0;
        const descriptor = value === null ? "No active habits" : metric === "hours" ? value.toFixed(1) + " hours" : Math.round(value) + "%";
        return <div key={day.day} className="heat-cell" title={descriptor} aria-label={format(day.date,"MMM d") + ", " + descriptor}
          style={{ background: `color-mix(in srgb, var(--accent) ${intensity}%, var(--panel-inset))` }}>{day.date.getDate()}</div>;
      })}
    </div>
  </section>;
}

export function StatsScreen() {
  const [period, setPeriod] = useState<Period>("Week");
  const data = useTrackerStore((s) => s.data);
  const today = useLocalDate();
  const reduced = useReducedMotion();
  if (!data || !today) return <Heading title="Stats">Review your focus time and habit trends.</Heading>;
  const start = period === "Week" ? startOfWeek(today, week) : period === "Month" ? startOfMonth(today) : today;
  const end = period === "Week" ? endOfWeek(today, week) : period === "Month" ? endOfMonth(today) : today;
  const previous = period === "Month" ? subMonths(start, 1) : subDays(start, period === "Week" ? 7 : 1);
  const days = aggregate(data, start, end);
  const recordedDays = days.filter((day) => day.date <= today);
  const summary = summarize(recordedDays);
  const habits = habitRange(data, start, today);
  const prior = summarize(aggregate(data, previous, subDays(start, 1)));
  const change = prior.hours ? (summary.hours - prior.hours) / prior.hours * 100 : null;
  const chart = days.map((day) => ({ ...day, label: format(day.date, "EEE"), percent: day.date <= today ? day.percent : null }));
  const categories = [...data.categories, { id: "uncategorized", name: "Uncategorized", color: "#8490b3" }];
  const summaries = [
    ["Focus time", summary.hours.toFixed(1) + "h"], ["Average per day", summary.average.toFixed(1) + "h"],
    ["Best day", summary.best ? format(summary.best.date, "MMM d") : "—"], ["Focus streak", focusStreak(data, today) + " days"],
    ["Habit success", habits.total === 0 ? "—" : Math.round(100 * habits.done / habits.total) + "%"],
  ];
  return <div className="page-stack">
    <Heading title="Stats">Review your focus time and habit trends.</Heading>
    <div className="row-between">
      <div className="tracker-actions period-buttons">{(["Today","Week","Month"] as const).map((label) =>
        <button key={label} aria-pressed={period === label} onClick={() => setPeriod(label)}>{label}</button>)}</div>
      <p className="muted">{format(start, "MMM d")}{period !== "Today" && " – " + format(end, "MMM d, yyyy")}</p>
    </div>
    <div className="stat-grid">{summaries.map(([label, value]) => <section key={label} className="surface-card tracker-card">
      <h2>{label}</h2><motion.strong key={value} className="stat-value" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }}>{label === "Focus time" ? <CountUp value={summary.hours} suffix="h" decimals={1} /> : label === "Average per day" ? <CountUp value={summary.average} suffix="h" decimals={1} /> : value}</motion.strong>
      {label === "Focus time" && <p className="stat-change muted">{change === null ? "No prior baseline" : <>{change >= 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}{Math.abs(Math.round(change))}% vs previous {period === "Today" ? "day" : period.toLowerCase()}</>}</p>}
    </section>)}</div>
    <GoalProgress period={period === "Today" ? undefined : period} breakdown={period !== "Today"} />
    {period === "Week" && <section className="surface-card tracker-card">
      <h2>Focus hours and habit completion</h2>
      <div className="chart-area"><ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chart} margin={{ top: 16, right: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 5" />
          <XAxis dataKey="label" stroke="var(--muted)" />
          <YAxis yAxisId="hours" width={40} stroke="var(--muted)" unit="h" />
          <YAxis yAxisId="pct" orientation="right" width={44} domain={[0, 100]} stroke="var(--muted)" unit="%" />
          <Tooltip contentStyle={{ background: "var(--panel-raised)", borderColor: "var(--line)", borderRadius: 8, color: "var(--ink)" }} itemStyle={{ color: "var(--ink)" }} formatter={(value, name) => [typeof value === "number" ? Number(value.toFixed(2)) : value, name]} />
          <Legend />
          {categories.map((cat) => <Bar key={cat.id} yAxisId="hours" dataKey={`categories.${cat.id}`} name={cat.name} stackId="focus" fill={cat.color} isAnimationActive={!reduced} animationDuration={500} />)}
          <Line yAxisId="pct" dataKey="percent" name="Habits %" stroke="var(--success)" strokeWidth={2} isAnimationActive={!reduced} animationDuration={650} />
        </ComposedChart>
      </ResponsiveContainer></div>
    </section>}
    {period === "Month" && <div className="tracker-grid">
      <Heatmap days={days} metric="hours" max={Math.max(1, ...days.map((day) => day.hours))} title="Daily focus hours" />
      <Heatmap days={days} metric="percent" max={100} title="Daily habit completion" />
    </div>}
  </div>;
}
