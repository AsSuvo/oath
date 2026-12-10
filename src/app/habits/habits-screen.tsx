"use client";

import { useState } from "react";
import { addDays, format, startOfWeek, subDays } from "date-fns";
import { Check } from "lucide-react";
import { Heading, Ring, useAction } from "@/components/ui/tracker-controls";
import { trackerRepository } from "@/lib/db/repository";
import { completion, dayDate, habitHistory, isHabitActive } from "@/lib/stats/habits";
import { localDay } from "@/lib/utils/dates";
import { useLocalDate } from "@/hooks/use-local-date";
import { useTrackerStore } from "@/store/tracker-store";
import type { DayKey, Habit } from "@/types/tracker";
import { HabitCard } from "./habit-card";
import { HabitForm } from "./habit-form";
import { WeeklyReview } from "./weekly-review";

export function HabitsScreen() {
  const data = useTrackerStore((state) => state.data);
  const today = useLocalDate();
  const action = useAction();
  const browserAlerts = useTrackerStore((state) => state.settings.habitSystemNotifications);
  const updateSettings = useTrackerStore((state) => state.updateSettings);
  const [editing, setEditing] = useState<Habit | "new" | null>(null);
  const [dayOverride, setDay] = useState<DayKey>();
  if (!today || !data) return <Heading title="Habits">Track what you practice and find your way back after a miss.</Heading>;

  const todayKey = localDay(today);
  const day = dayOverride && dayOverride <= todayKey ? dayOverride : todayKey;
  const currentDay = dayDate(day);
  const result = completion(data, day);
  const weekStart = startOfWeek(currentDay, { weekStartsOn: 1 });
  const week = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const active = data.habits.filter((habit) => isHabitActive(habit, day));

  function save(habit: Habit) {
    void action.run(async () => {
      if (editing === "new") await trackerRepository.saveHabit(habit);
      else await trackerRepository.updateHabit(habit.id, (current) => ({
        ...habit, pauses: current.pauses, comebacks: current.comebacks, endsOn: current.endsOn,
      }));
      setEditing(null);
    }, "Habit saved.");
  }

  function toggleBrowserAlerts() {
    void action.run(async () => {
      if (!browserAlerts && (!("Notification" in window) || await Notification.requestPermission() !== "granted")) {
        throw new Error("Browser alerts are unavailable. In-app reminders still work while Oath is open.");
      }
      await updateSettings({ habitSystemNotifications: !browserAlerts });
    });
  }

  return <div className="page-stack">
    <header className="page-heading dashboard-heading">
      <div><h1>Habits</h1><p>Track what you practice and find your way back after a miss.</p></div>
      <button type="button" className="quick-start-button" onClick={() => setEditing("new")}>Add habit</button>
    </header>
    {editing && <section className="surface-card tracker-card">
      <HabitForm key={editing === "new" ? "new" : editing.id} habit={editing === "new" ? null : editing} today={todayKey}
        busy={action.busy} onSave={save} onCancel={() => setEditing(null)} />
    </section>}
    <section className="surface-card tracker-card habit-summary" aria-labelledby="habit-summary-heading">
      <div className="habit-summary-copy">
        <h2 id="habit-summary-heading">Check-in progress</h2>
        <label>Check-in date<input type="date" max={todayKey} value={day} onChange={(event) => setDay(event.target.value as DayKey || undefined)} /></label>
        <div className="tracker-actions">
          <button type="button" onClick={() => setDay(localDay(subDays(today, 1)))}>Yesterday</button>
          {day !== todayKey && <button type="button" onClick={() => setDay(undefined)}>Today</button>}
        </div>
      </div>
      <Ring value={(result.percent ?? 0) / 100}><strong>{result.percent === null ? "—" : Math.round(result.percent) + "%"}</strong><span>{result.done} / {result.total} done</span></Ring>
      <div className="habit-week" role="group" aria-label="Weekly check-ins">
        {week.map((date) => {
          const key = localDay(date);
          const { done, total } = completion(data, key);
          const complete = total > 0 && done === total;
          const summary = key > todayKey ? "Future date" : total ? `${done} of ${total} done` : "No check-ins due";
          return <button key={key} type="button" aria-pressed={key === day} aria-current={key === todayKey ? "date" : undefined}
            aria-label={`${format(date, "EEEE, MMM d")}, ${summary}`} disabled={key > todayKey} onClick={() => setDay(key)}>
            <span>{format(date, "EEE")}</span><strong>{format(date, "d")}</strong>
            <small aria-hidden="true">{key > todayKey || !total ? "—" : complete ? <Check size={13} /> : `${done}/${total}`}</small>
          </button>;
        })}
      </div>
    </section>
    <section className="surface-card tracker-card">
      <h2>{format(currentDay, "EEEE, MMM d")}</h2>
      {active.length === 0 && <p className="muted">There are no active habits for this date.</p>}
      {active.map((habit) => <HabitCard key={habit.id + day} habit={habit} history={habitHistory(data, habit, todayKey)} date={currentDay}
        today={today} onSelectDate={setDay} onEdit={() => { setEditing(habit); window.scrollTo({ top: 0 }); }} />)}
    </section>
    <WeeklyReview data={data} today={today} />
    <section className="surface-card tracker-card">
      <details className="habit-details">
        <summary>Reminder settings</summary>
        <p className="muted">Reminders run while Oath is open. Browser alerts can also appear when the tab is in the background.</p>
        <div className="tracker-actions">
          <button type="button" aria-pressed={browserAlerts} disabled={action.busy}
            onClick={toggleBrowserAlerts}>Browser alerts</button>
        </div>
      </details>
    </section>
  </div>;
}
