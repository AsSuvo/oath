"use client";

import { useState, type FormEvent } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { Check } from "lucide-react";
import { Heading, Ring, useAction } from "@/components/ui/tracker-controls";
import { trackerRepository } from "@/lib/db/repository";
import { completion, habitStreak, isHabitActive } from "@/lib/stats";
import { localDay } from "@/lib/utils/dates";
import { useLocalDate } from "@/hooks/use-local-date";
import { useTrackerStore } from "@/store/tracker-store";
import type { CheckInStatus, Habit } from "@/types/tracker";

export function HabitsScreen() {
  const data = useTrackerStore((s) => s.data);
  const today = useLocalDate();
  const action = useAction();
  const [editing, setEditing] = useState<Habit | "new" | null>(null);
  const [dayOverride, setDay] = useState("");
  if (!today || !data) return <Heading title="Habits">Check in on the habits you want to build or break.</Heading>;
  const todayKey = localDay(today);
  const currentDay = dayOverride ? new Date(dayOverride + "T12:00:00") : today;
  const day = localDay(currentDay);
  const result = completion(data, day);
  const habit = editing && editing !== "new" ? editing : null;
  const weekStart = startOfWeek(currentDay, { weekStartsOn: 1 });
  const week = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name")).trim();
    if (!name) return;
    void action.run(async () => {
      await trackerRepository.saveHabit({
        id: habit?.id ?? crypto.randomUUID(), name, kind: fields.get("kind") === "dont" ? "dont" : "do",
        weeklyTarget: Number(fields.get("weekly")) || null, startsOn: habit?.startsOn ?? todayKey, endsOn: habit?.endsOn ?? null,
      });
      setEditing(null);
    }, "Habit saved.");
  }

  return <div className="page-stack">
    <Heading title="Habits">Check in on the habits you want to build or break.</Heading>
    <section className="surface-card tracker-card habit-summary" aria-labelledby="habit-summary-heading">
      <div className="habit-summary-copy">
        <h2 id="habit-summary-heading">Check-in progress</h2>
        <label>Check-in date<input type="date" max={todayKey} value={day} onChange={(e) => setDay(e.target.value)} /></label>
      </div>
      <Ring value={(result.percent ?? 0) / 100}><strong>{result.percent === null ? "—" : Math.round(result.percent) + "%"}</strong><span>{result.done} / {result.total} done</span></Ring>
      <div className="habit-week" role="group" aria-label="Weekly check-ins">
        {week.map((date) => {
          const key = localDay(date);
          const { done, total } = completion(data, key);
          const complete = total > 0 && done === total;
          const summary = key > todayKey ? "Future date" : total ? `${done} of ${total} done` : "No habits";

          return <button key={key} type="button" aria-pressed={key === day} aria-current={key === todayKey ? "date" : undefined}
            aria-label={`${format(date, "EEEE, MMM d")}, ${summary}`} disabled={key > todayKey} onClick={() => setDay(key)}>
            <span>{format(date, "EEE")}</span><strong>{format(date, "d")}</strong>
            <small aria-hidden="true">{key > todayKey || !total ? "—" : complete ? <Check size={13} /> : `${done}/${total}`}</small>
          </button>;
        })}
      </div>
    </section>
    <section className="surface-card tracker-card">
      <div className="row-between">
        <h2>{format(currentDay, "EEEE, MMM d")}</h2>
        <button className="tracker-primary" onClick={() => setEditing("new")}>Add habit</button>
      </div>
      {editing && <form className="edit-form" key={habit?.id ?? "new"} onSubmit={save}>
        <div className="field-grid">
          <label>Name<input name="name" required maxLength={80} defaultValue={habit?.name} /></label>
          <label>Type<select name="kind" defaultValue={habit?.kind ?? "do"}><option value="do">Do</option><option value="dont">Don’t</option></select></label>
          <label>Target<select name="weekly" defaultValue={habit?.weeklyTarget ?? ""}><option value="">Daily</option>{[1,2,3,4,5,6,7].map((value) => <option key={value} value={value}>{value} days per week</option>)}</select></label>
        </div>
        <div className="tracker-actions"><button className="tracker-primary" disabled={action.busy}>Save habit</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
      {!result.total && <p className="muted">There are no active habits for this date.</p>}
      {data.habits.filter((item) => isHabitActive(item, day)).map((item) => {
        const streak = habitStreak(data, item.id, today);
        const storedStatus = data.checkIns.find((entry) => entry.day === day && entry.habitId === item.id)?.status;
        const status = storedStatus === "done" || storedStatus === "resisted"
          ? item.kind === "do" ? "done" : "resisted"
          : storedStatus;
        const weekDone = data.checkIns.filter((entry) => entry.habitId === item.id && entry.day >= localDay(weekStart) && entry.day < localDay(addDays(weekStart, 7)) && entry.status !== "failed").length;
        const unit = item.weeklyTarget ? "weeks" : "days";
        return <div className="tracker-row" key={item.id}>
          <div><strong>{item.name}</strong><p className="muted">{item.kind === "do" ? "Do" : "Don’t"} · {item.weeklyTarget ? `${weekDone}/${item.weeklyTarget} this week` : "Daily"} · Streak {streak.current} {unit} · Best {streak.best}</p></div>
          <div className="tracker-actions">
            {(item.kind === "do" ? ["done"] : ["resisted", "failed"]).map((value) => <button key={value} disabled={action.busy} aria-pressed={status === value} onClick={() => void action.run(() => status === value
              ? trackerRepository.deleteCheckIn(item.id, day)
              : trackerRepository.saveCheckIn({ habitId: item.id, day, status: value as CheckInStatus }))}>{value[0].toUpperCase() + value.slice(1)}</button>)}
            <button onClick={() => setEditing(item)}>Edit</button>
            <button disabled={action.busy || !isHabitActive(item, todayKey)} onClick={() => {
              if (window.confirm("Archive this habit starting tomorrow?")) void action.run(() => trackerRepository.saveHabit({ ...item, endsOn: localDay(addDays(today, 1)) }), "Habit archived starting tomorrow.");
            }}>Archive</button>
          </div>
        </div>;
      })}
    </section>
  </div>;
}
