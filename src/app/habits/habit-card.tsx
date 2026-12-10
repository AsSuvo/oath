"use client";

import { useState, type FormEvent } from "react";
import { addDays, eachDayOfInterval, format, startOfWeek, subDays } from "date-fns";
import { Award, Check, Plus } from "lucide-react";
import { ProgressBar, useAction } from "@/components/ui/tracker-controls";
import { trackerRepository } from "@/lib/db/repository";
import { dayDate, habitComeback, habitPeriod, habitTarget, isHabitActive, isHabitComplete, isHabitPaused, isHabitScheduled, milestones, obstacles, recentMisses, streakSummary } from "@/lib/stats/habits";
import { localDay } from "@/lib/utils/dates";
import type { DayKey, Habit, HabitCheckIn, HabitMood, HabitObstacle } from "@/types/tracker";
import { HabitHistory } from "./habit-history";

export function HabitCard({ habit, history, date, today, onEdit, onSelectDate }: {
  habit: Habit; history: ReadonlyMap<DayKey, HabitCheckIn>; date: Date; today: Date;
  onEdit: () => void; onSelectDate: (day: DayKey) => void;
}) {
  const action = useAction();
  const [editingLog, setEditingLog] = useState(false);
  const [planningPause, setPlanningPause] = useState(false);
  const day = localDay(date);
  const todayKey = localDay(today);
  const checkIn = history.get(day);
  const complete = isHabitComplete(checkIn);
  const paused = isHabitPaused(habit, day);
  const due = isHabitScheduled(habit, day);
  const comeback = habitComeback(habit, day);
  const target = habitTarget(habit, day);
  const amount = checkIn?.amount ?? (complete ? target : 0) ?? 0;
  const unit = habit.measurement?.unit === "minutes" ? "min" : "reps";
  const streak = streakSummary(habit, history, today);
  const streakUnit = habit.weeklyTarget ? "week" : "day";
  const lastSeven = eachDayOfInterval({ start: subDays(today, 6), end: today })
    .filter((date) => isHabitComplete(history.get(localDay(date)))).length;
  const misses = day === todayKey && due && !complete ? recentMisses(habit, history, today) : 0;
  const scheduledPauses = habit.pauses?.filter((pause) => pause.from > todayKey) ?? [];
  const earned = milestones.filter((value) => value <= streak.total);
  const weekStart = startOfWeek(date, { weekStartsOn: 1 });
  const weekly = habit.weeklyTarget
    ? habitPeriod(habit, history, weekStart, addDays(weekStart, 6))
    : null;

  function entryWithAmount(entry: HabitCheckIn, value: number): HabitCheckIn {
    return { ...entry, amount: value, status: value >= (target ?? 1) ? "done" : "logged" };
  }

  function toggleLog(status: "done" | "resisted" | "failed") {
    void action.run(() => trackerRepository.updateCheckIn(habit.id, day, (entry) => {
      if (entry.status === status || (status !== "failed" && isHabitComplete(entry))) {
        if (entry.note || entry.mood || entry.obstacle) return { ...entry, status: "logged", amount: undefined };
        return null;
      }
      return { ...entry, status };
    }));
  }

  function addAmount(increment: number) {
    void action.run(() => trackerRepository.updateCheckIn(habit.id, day, (entry) => {
      const existing = entry.amount ?? (isHabitComplete(entry) ? target : 0) ?? 0;
      return entryWithAmount(entry, Math.min(1_000_000, existing + increment));
    }));
  }

  function saveLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const note = String(fields.get("note") ?? "").trim();
    const mood = fields.get("mood") as HabitMood | "";
    const obstacle = fields.get("obstacle") as HabitObstacle | "";
    const value = fields.get("amount");
    void action.run(async () => {
      await trackerRepository.updateCheckIn(habit.id, day, (entry) => {
        const next = value !== null ? entryWithAmount(entry, Number(value)) : entry;
        if (next.status === "logged" && !next.amount && !note && !mood && !obstacle) return null;
        return { ...next, note: note || undefined, mood: mood || undefined, obstacle: obstacle || undefined };
      });
      setEditingLog(false);
    }, "Reflection saved.");
  }

  function startComeback() {
    const tinyTarget = habit.measurement
      ? habit.measurement.tinyTarget ?? Math.max(1, Math.floor(habit.measurement.target / 4))
      : undefined;
    void action.run(() => trackerRepository.startHabitComeback(habit.id, {
      from: todayKey, through: localDay(addDays(today, 6)), target: tinyTarget,
    }), "A smaller goal is set for the next seven days.");
  }

  function savePause(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const from = fields.get("from") as DayKey;
    const through = fields.get("through") as DayKey;
    void action.run(async () => {
      if (!from || !through || from < todayKey || through < from) throw new Error("Choose an end date on or after the start.");
      await trackerRepository.updateHabit(habit.id, (current) => ({ ...current, pauses: [...(current.pauses ?? []), { from, through }] }));
      setPlanningPause(false);
    }, "Pause scheduled.");
  }

  function resume() {
    const yesterday = localDay(subDays(today, 1));
    void action.run(() => trackerRepository.updateHabit(habit.id, (current) => ({
      ...current,
      pauses: current.pauses?.flatMap((pause) => pause.from <= todayKey && todayKey <= pause.through
        ? pause.from < todayKey ? [{ ...pause, through: yesterday }] : []
        : [pause]),
    })), "Habit resumed.");
  }

  return <article className="habit-card">
    <div className="row-between">
      <div>
        <h3>{habit.name}</h3>
        <p className="muted">{habit.kind === "dont" ? "Avoid" : "Build"} · {weekly ? `${weekly.done}/${weekly.total} this week`
          : habit.weekdays?.length ? "Selected weekdays" : "Daily"}{paused ? " · Paused" : due ? "" : " · Rest day"}</p>
      </div>
      <div className="tracker-actions">
        {due && (target !== undefined ? <>
          <button className="tracker-primary" disabled={action.busy || complete}
            onClick={() => addAmount(habit.measurement?.unit === "minutes" ? 5 : 1)}><Plus size={15} aria-hidden="true" />
            {habit.measurement?.unit === "minutes" ? "5 min" : "1"}</button>
          <button type="button" disabled={action.busy || complete} onClick={() => void action.run(
            () => trackerRepository.updateCheckIn(habit.id, day, (entry) => entryWithAmount(entry, target))
          )}>Log target</button>
        </> : <>
          <button className="habit-check" aria-pressed={complete} disabled={action.busy} onClick={() => toggleLog(habit.kind === "do" ? "done" : "resisted")}>
            <Check size={16} aria-hidden="true" /> {habit.kind === "do" ? "Done" : "Resisted"}
          </button>
          <button type="button" aria-pressed={checkIn?.status === "failed"} disabled={action.busy}
            onClick={() => toggleLog("failed")}>Not today</button>
        </>)}
        {(due || checkIn) && <button type="button" aria-expanded={editingLog} onClick={() => setEditingLog(!editingLog)}>{target !== undefined ? "Log details" : "Reflect"}</button>}
        {day === todayKey && paused && <button type="button" onClick={resume}>Resume today</button>}
      </div>
    </div>
    {habit.identity && <p className="muted">I’m becoming someone who {habit.identity}.</p>}
    {(habit.routine || habit.cueTime || habit.cueLocation) && <p className="muted">
      {[habit.routine && `After I ${habit.routine}`, habit.cueTime, habit.cueLocation].filter(Boolean).join(" · ")}
    </p>}
    {target !== undefined && (due || checkIn) && <div className="habit-amount">
      <span>{amount} / {target} {unit}</span>
      <ProgressBar value={amount / target} label={`${habit.name} amount`} valueText={`${amount} of ${target} ${unit}`} />
    </div>}
    <div className="habit-metrics">
      <span><strong>{lastSeven}/7</strong> days</span>
      <span><strong>{streak.current}</strong> {streakUnit}{streak.current === 1 ? "" : "s"} in a row</span>
      <span>Best <strong>{streak.best}</strong></span>
      <span><strong>{streak.total}</strong> {streak.total === 1 ? "day" : "days"} completed</span>
    </div>
    {earned.length > 0 && <div className="habit-badges" aria-label="Milestones">
      {earned.map((n) => <span key={n}><Award size={14} aria-hidden="true" /> {n} days</span>)}
      {habit.reward && <span>Reward · {habit.reward}</span>}
    </div>}
    {comeback && <p className="habit-nudge">Comeback week · {habit.tinyStep || (target ? `Smaller target through ${format(dayDate(comeback.through), "MMM d")}` : "Keep the first step small.")}</p>}
    {!comeback && habit.tinyStep && <p className="muted">Tiny step · {habit.tinyStep}</p>}
    {misses === 1 && !comeback && <p className="habit-nudge">Missed your last check-in? Today is a fresh start.</p>}
    {misses >= 2 && !comeback && habit.kind === "do" && <div className="habit-nudge row-between">
      <span>Ready to come back? Try a smaller step for a week.</span>
      <button type="button" disabled={action.busy} onClick={startComeback}>Start comeback</button>
    </div>}
    {!editingLog && checkIn?.note && <p className="habit-note">{checkIn.note}</p>}
    {editingLog && <form className="edit-form" onSubmit={saveLog}>
      <div className="field-grid">
        {target !== undefined && <label>Amount ({unit})<input name="amount" type="number" min="0" max="1000000" defaultValue={amount} required /></label>}
        <label>Mood<select name="mood" defaultValue={checkIn?.mood ?? ""}><option value="">Choose a mood</option>
          <option value="energized">Energized</option><option value="steady">Steady</option><option value="low">Low energy</option></select></label>
        <label>What got in the way?<select name="obstacle" defaultValue={checkIn?.obstacle ?? ""}><option value="">No obstacle to record</option>
          {Object.entries(obstacles).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></label>
        <label>Note<textarea name="note" rows={2} maxLength={1000} defaultValue={checkIn?.note} /></label>
      </div>
      <div className="tracker-actions">
        <button className="tracker-primary" disabled={action.busy}>Save reflection</button>
        <button type="button" onClick={() => setEditingLog(false)}>Cancel</button>
      </div>
    </form>}
    <div className="habit-card-footer">
      <HabitHistory habit={habit} history={history} date={date} today={today} onSelectDate={onSelectDate} />
      <details className="habit-details">
        <summary>Manage habit</summary>
        <div className="tracker-actions">
          <button type="button" onClick={onEdit}>Edit</button>
          {isHabitActive(habit, todayKey) && <>
            <button type="button" onClick={() => setPlanningPause(!planningPause)}>Schedule pause</button>
            {habit.kind === "do" && !habitComeback(habit, todayKey) && <button type="button" disabled={action.busy} onClick={startComeback}>Try a smaller goal</button>}
            <button type="button" disabled={action.busy} onClick={() => {
              if (window.confirm("Archive this habit starting tomorrow?")) void action.run(
                () => trackerRepository.updateHabit(habit.id, (current) => ({ ...current, endsOn: localDay(addDays(today, 1)) })), "Habit archived starting tomorrow."
              );
            }}>Archive</button>
          </>}
        </div>
        {scheduledPauses.length > 0 && <ul className="review-habits">
          {scheduledPauses.map((pause, index) => <li key={`${pause.from}-${pause.through}-${index}`}>
            <span>Paused {format(dayDate(pause.from), "MMM d")} – {format(dayDate(pause.through), "MMM d")}</span>
            <button type="button" disabled={action.busy} onClick={() => void action.run(() => trackerRepository.updateHabit(habit.id, (current) => ({
              ...current, pauses: current.pauses?.filter((item) => item.from !== pause.from || item.through !== pause.through),
            })), "Pause cancelled.")}>Cancel pause</button>
          </li>)}
        </ul>}
        {planningPause && <form className="edit-form" onSubmit={savePause}>
          <div className="field-grid">
            <label>Pause from<input name="from" type="date" min={todayKey} defaultValue={todayKey} required /></label>
            <label>Pause through<input name="through" type="date" min={todayKey} defaultValue={localDay(addDays(today, 2))} required /></label>
          </div>
          <button className="tracker-primary" disabled={action.busy}>Save pause</button>
        </form>}
      </details>
    </div>
  </article>;
}
