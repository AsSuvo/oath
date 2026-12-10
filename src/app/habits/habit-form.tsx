"use client";

import { useState, type FormEvent } from "react";
import type { DayKey, Habit, HabitKind, HabitMeasure } from "@/types/tracker";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
type Schedule = "daily" | "weekdays" | "weekly";

export function HabitForm({ habit, today, busy, onSave, onCancel }: {
  habit: Habit | null; today: DayKey; busy: boolean;
  onSave: (habit: Habit) => void; onCancel: () => void;
}) {
  const [kind, setKind] = useState<HabitKind>(habit?.kind ?? "do");
  const [schedule, setSchedule] = useState<Schedule>(habit?.weekdays?.length ? "weekdays" : habit?.weeklyTarget ? "weekly" : "daily");
  const [unit, setUnit] = useState<HabitMeasure | "yes-no">(habit?.measurement?.unit ?? "yes-no");
  const [selectedDays, setDays] = useState(habit?.weekdays ?? []);
  const measuring = kind === "do" && unit !== "yes-no";

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = (key: string) => String(fields.get(key) ?? "").trim();
    const name = text("name");
    const startsOn = (text("startsOn") || today) as DayKey;
    const target = Number(fields.get("target"));
    const tinyTarget = Number(fields.get("tinyTarget"));
    if (!name || (schedule === "weekdays" && !selectedDays.length)) return;

    onSave({
      id: habit?.id ?? crypto.randomUUID(), name, kind, startsOn: habit?.startsOn ?? startsOn, endsOn: habit?.endsOn ?? null,
      weeklyTarget: schedule === "weekly" ? Number(fields.get("weekly")) : null,
      weekdays: schedule === "weekdays" ? selectedDays : undefined,
      measurement: measuring ? { unit, target, tinyTarget: tinyTarget ? Math.min(tinyTarget, target) : undefined } : undefined,
      graceDays: Number(fields.get("graceDays")),
      tinyStep: text("tinyStep") || undefined, routine: text("routine") || undefined,
      cueTime: text("cueTime") || undefined, cueLocation: text("cueLocation") || undefined,
      reminder: fields.has("reminder"),
      identity: text("identity") || undefined, reward: text("reward") || undefined,
      pauses: habit?.pauses, comebacks: habit?.comebacks,
    });
  }

  return <form className="edit-form habit-form" onSubmit={save}>
    <h3>{habit ? "Edit habit" : "New habit"}</h3>
    <div className="field-grid">
      <label>Habit name<input name="name" required maxLength={80} defaultValue={habit?.name} placeholder="Read after breakfast" /></label>
      {!habit && <label>Start date<input name="startsOn" type="date" max={today} defaultValue={today} required /></label>}
      <label>Direction<select value={kind} onChange={(event) => setKind(event.target.value as HabitKind)}>
        <option value="do">Build a habit</option><option value="dont">Avoid a habit</option>
      </select></label>
      <label>Schedule<select value={schedule} onChange={(event) => setSchedule(event.target.value as Schedule)}>
        <option value="daily">Every day</option><option value="weekdays">Specific weekdays</option><option value="weekly">Times per week</option>
      </select></label>
      {schedule === "weekly" && <label>Days per week<input name="weekly" type="number" min="1" max="7" required defaultValue={habit?.weeklyTarget ?? 3} /></label>}
      {kind === "do" && <label>Tracking<select value={unit} onChange={(event) => setUnit(event.target.value as HabitMeasure | "yes-no")}>
        <option value="yes-no">Yes / no</option><option value="count">Count</option><option value="minutes">Minutes</option>
      </select></label>}
      {measuring && <>
        <label>Target ({unit})<input name="target" type="number" min="1" max="1000000" required defaultValue={habit?.measurement?.target ?? (unit === "minutes" ? 30 : 8)} /></label>
        <label>Tiny target ({unit})<input name="tinyTarget" type="number" min="1" max="1000000" defaultValue={habit?.measurement?.tinyTarget ?? (unit === "minutes" ? 5 : 1)} /></label>
      </>}
      <label>Grace days per week<select name="graceDays" defaultValue={habit?.graceDays ?? 0}>
        {[0, 1, 2, 3].map((value) => <option key={value} value={value}>{value}</option>)}
      </select></label>
    </div>
    {schedule === "weekdays" && <fieldset className="habit-weekdays">
      <legend>Choose at least one day</legend>
      <div className="tracker-actions">{weekdays.map((label, index) =>
        <button key={label} type="button" aria-pressed={selectedDays.includes(index)}
          onClick={() => setDays((days) => days.includes(index) ? days.filter((day) => day !== index) : [...days, index])}>{label}</button>)}</div>
    </fieldset>}
    <p className="muted">Grace days protect your streak while completed days still earn the credit.</p>
    <details className="habit-details">
      <summary>Tiny step, cues, and motivation</summary>
      <p className="muted">Make the first version small enough to do on a busy day.</p>
      <div className="field-grid">
        <label>Tiny version <input name="tinyStep" maxLength={120} defaultValue={habit?.tinyStep} placeholder="Read one page" /></label>
        <label>After I… <input name="routine" maxLength={120} defaultValue={habit?.routine} placeholder="Make my morning coffee" /></label>
        <label>Reminder or cue time <input name="cueTime" type="time" defaultValue={habit?.cueTime} /></label>
        <label>Location cue <input name="cueLocation" maxLength={120} defaultValue={habit?.cueLocation} placeholder="At my desk" /></label>
        <label>I’m becoming someone who… <input name="identity" maxLength={120} defaultValue={habit?.identity} /></label>
        <label>Milestone reward <input name="reward" maxLength={120} defaultValue={habit?.reward} /></label>
      </div>
      <label className="sound-setting"><input type="checkbox" name="reminder" defaultChecked={habit?.reminder} /> Remind me at the cue time while Oath is open</label>
    </details>
    <div className="tracker-actions">
      <button className="tracker-primary" disabled={busy || (schedule === "weekdays" && !selectedDays.length)}>Save habit</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}
