"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAction } from "@/components/ui/tracker-controls";
import { demoData, parseBackup } from "@/lib/db/backup";
import { addTrackerData, trackerRepository } from "@/lib/db/repository";
import { localDay } from "@/lib/utils/dates";
import { useTrackerStore } from "@/store/tracker-store";
import type { Category, TrackerSettings } from "@/types/tracker";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function TrackerSettingsPanel() {
  const settings = useTrackerStore((s) => s.settings);
  const data = useTrackerStore((s) => s.data);
  const update = useTrackerStore((s) => s.updateSettings);
  const reload = useTrackerStore((s) => s.loadSettings);
  const action = useAction();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  if (!data) return null;
  const category = editing !== "new" ? editing : null;

  function saveGoals(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void action.run(async () => {
      const weights = weekdays.map((_, index) => Number(values.get(`weight-${index}`))) as TrackerSettings["goalWeekdayWeights"];
      if (!weights.some((weight) => weight > 0)) throw new Error("Give at least one day a weight above zero.");
      await update({
        dailyGoalMinutes: Number(values.get("minutes")),
        weeklyGoalMinutes: Number(values.get("weekly")),
        monthlyGoalMinutes: Number(values.get("monthly")),
        goalWeekdayWeights: weights,
        successThreshold: Number(values.get("threshold")),
        angryCheckTime: String(values.get("angry")), sleepyCheckTime: String(values.get("sleepy")),
        soundEnabled: values.has("sound"),
      });
    }, "Settings saved.");
  }

  function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name")).trim();
    if (!name) return;
    void action.run(async () => {
      await trackerRepository.saveCategory({ id: category?.id ?? crypto.randomUUID(), name, color: String(values.get("color")), archivedAt: null });
      setEditing(null);
    }, "Category saved.");
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, data, settings }, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `oath-${localDay(new Date())}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <section id="focus-goals" className="surface-card tracker-card">
      <h2>Focus goals</h2>
      <form onSubmit={saveGoals} className="edit-form" key={JSON.stringify(settings)}>
        <div className="field-grid">
          <label>Daily focus goal (minutes)<input name="minutes" type="number" required min="1" max="1440" defaultValue={settings.dailyGoalMinutes} /></label>
          <label>Weekly focus goal (minutes)<input name="weekly" type="number" required min="0" max="10080" defaultValue={settings.weeklyGoalMinutes} /></label>
          <label>Monthly focus goal (minutes)<input name="monthly" type="number" required min="0" max="44640" defaultValue={settings.monthlyGoalMinutes} /></label>
        </div>
        <p className="muted">Set a weekly or monthly goal to 0 to turn it off. The daily goal is tracked separately.</p>
        <fieldset className="goal-weight-settings">
          <legend>Split weekly and monthly goals across your days</legend>
          <p className="muted">Days with equal weights get equal shares. Use 0 for a day off or 2 to plan twice as much as a day marked 1.</p>
          <div className="goal-weights">{weekdays.map((day, index) => <label key={day}>{day}
            <input name={`weight-${index}`} type="number" required min="0" max="10" defaultValue={settings.goalWeekdayWeights[index]} />
          </label>)}</div>
        </fieldset>
        <h2>Watcher</h2>
        <div className="field-grid">
          <label>Habit success threshold (%)<input name="threshold" type="number" required min="1" max="100" defaultValue={settings.successThreshold} /></label>
          <label>Angry check time<input name="angry" type="time" required defaultValue={settings.angryCheckTime} /></label>
          <label>Sleepy check time<input name="sleepy" type="time" required defaultValue={settings.sleepyCheckTime} /></label>
        </div>
        <label className="sound-setting"><input name="sound" type="checkbox" defaultChecked={settings.soundEnabled} /> Play timer sounds</label>
        <div className="tracker-actions"><button disabled={action.busy} className="tracker-primary">Save settings</button></div>
      </form>
    </section>
    <section className="surface-card tracker-card">
      <div className="row-between"><h2>Categories</h2><button onClick={() => setEditing("new")}>Add category</button></div>
      {editing && <form className="edit-form" key={category?.id ?? "new"} onSubmit={saveCategory}>
        <div className="field-grid">
          <label>Name<input name="name" required maxLength={50} defaultValue={category?.name} /></label>
          <label>Color<input name="color" type="color" defaultValue={category?.color ?? "#9f82ff"} /></label>
        </div>
        <div className="tracker-actions"><button className="tracker-primary" disabled={action.busy}>Save category</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
      {data.categories.filter((item) => !item.archivedAt).map((item) => <div className="tracker-row" key={item.id}>
        <div className="tracker-actions"><span className="color-preview" style={{ background: item.color }} />{item.name}</div>
        <div className="tracker-actions"><button onClick={() => setEditing(item)}>Edit</button><button disabled={action.busy} onClick={() => {
          if (window.confirm("Archive this category? Existing sessions will keep it.")) void action.run(() => trackerRepository.saveCategory({ ...item, archivedAt: new Date().toISOString() }), "Category archived.");
        }}>Archive</button></div>
      </div>)}
    </section>
    <section className="surface-card tracker-card"><div className="row-between"><h2>Habits</h2><Link className="text-link" href="/habits">Manage habits</Link></div></section>
    <section className="surface-card tracker-card">
      <h2>Data and backups</h2><p className="muted">Backups include habit notes and mood entries. Import merges records by ID and applies the backup’s preferences. An active local timer takes priority.</p>
      <div className="tracker-actions">
        <button onClick={download}>Export JSON</button>
        <label className="file-control">Import JSON<input type="file" accept=".json,application/json" disabled={action.busy} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void action.run(async () => {
            const backup = parseBackup(await file.text());
            await addTrackerData(backup.data, backup.settings);
            await reload();
          }, "Backup imported.");
        }} /></label>
        <button disabled={action.busy} onClick={() => {
          if (window.confirm("Add demo sessions and habits to your local data?")) void action.run(() => addTrackerData(demoData(new Date())), "Demo data added.");
        }}>Add demo data</button>
      </div>
    </section>
  </>;
}
