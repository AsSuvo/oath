"use client";

import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { motion } from "motion/react";
import { Check, Pause, Play, Target, TimerReset } from "lucide-react";
import { Heading, Ring, useAction, useClock } from "@/components/ui/tracker-controls";
import { changeTimer, trackerRepository } from "@/lib/db/repository";
import { elapsed, sessionMs } from "@/lib/stats";
import { playTimerSound } from "@/lib/utils/sound";
import { GoalProgress } from "@/components/ui/goal-progress";
import { FocusDial } from "@/components/ui/focus-dial";
import { CountUp } from "@/components/ui/count-up";
import { useTrackerStore } from "@/store/tracker-store";
import type { ActiveTimer, Session } from "@/types/tracker";

function clock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((v) => String(v).padStart(2, "0")).join(":");
}

export function TimerScreen() {
  const data = useTrackerStore((s) => s.data);
  const goal = useTrackerStore((s) => s.settings.dailyGoalMinutes);
  const sound = useTrackerStore((s) => s.settings.soundEnabled);
  const now = useClock();
  const action = useAction();
  const [categoryId, setCategory] = useState("");
  const [lastDuration, setLastDuration] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<Session | "new" | null>(null);
  const timer = data?.timer;
  const categories = data?.categories ?? [];
  const todayMs = now ? data?.sessions.reduce((sum, entry) => sum + sessionMs(entry, new Date(now)), 0) ?? 0 : 0;
  const delta = timer && now ? elapsed(timer, now) : 0;

  const focusState = timer?.runningSince ? "running" : timer ? "paused" : lastDuration !== null ? "saved" : "ready";

  function transition(stop = false) {
    if (sound) playTimerSound(stop);
    void action.run(async () => {
      const timestamp = new Date().toISOString();
      if (!timer) {
        await changeTimer(null, { id: crypto.randomUUID(), startedAt: timestamp, runningSince: timestamp, elapsedMs: 0,
          categoryId: categoryId || null, note: note.trim(), intervals: [] });
        setLastDuration(null);
        return;
      }
      const durationMs = elapsed(timer, Date.parse(timestamp));
      const intervals = [...(timer.intervals ?? [])];
      if (timer.runningSince) intervals.push({ start: timer.runningSince, end: timestamp });
      const recordedIntervals = timer.intervals ? intervals : undefined;
      const next: ActiveTimer = {
        ...timer, elapsedMs: durationMs, intervals: recordedIntervals, runningSince: timer.runningSince ? null : timestamp,
      };
      if (stop) {
        const saved = await trackerRepository.finishTimer({
          id: timer.id, startedAt: timer.startedAt, endedAt: timestamp, durationMs, intervals: recordedIntervals,
          categoryId: timer.categoryId, note: timer.note,
        }, timer);
        if (!saved) throw new Error("The timer changed in another tab. Try again.");
        setLastDuration(durationMs);
        setNote("");
      } else await changeTimer(timer, next);
    }, stop ? "Session saved." : undefined);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const start = new Date(String(fields.get("start")));
    const end = new Date(String(fields.get("end")));
    const record = editing && editing !== "new" ? editing : null;
    const unchanged = record && format(new Date(record.startedAt), "yyyy-MM-dd'T'HH:mm") === fields.get("start") &&
      format(new Date(record.endedAt), "yyyy-MM-dd'T'HH:mm") === fields.get("end");
    void action.run(async () => {
      if (!unchanged && (!(end > start) || end.getTime() > Date.now())) throw new Error("Choose an end after the start and no later than now.");
      await trackerRepository.saveSession({
        id: record?.id ?? crypto.randomUUID(), startedAt: unchanged ? record.startedAt : start.toISOString(),
        endedAt: unchanged ? record.endedAt : end.toISOString(), durationMs: unchanged ? record.durationMs : +end - +start,
        intervals: unchanged ? record.intervals : undefined, categoryId: String(fields.get("category")) || null,
        note: String(fields.get("note")).trim(),
      });
      setEditing(null);
    }, "Session saved.");
  }

  const categoryOptions = (selected?: string | null) => <>
    <option value="">Uncategorized</option>
    {categories.filter((cat) => !cat.archivedAt || cat.id === selected).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
  </>;

  const record = editing && editing !== "new" ? editing : null;
  return <div className="page-stack">
    <Heading title="Timer">Track your study and work sessions.</Heading>
    <div className="tracker-grid focus-layout">
      <section className="surface-card tracker-card focus-studio" aria-labelledby="session-title">
        <h2 id="session-title"><TimerReset size={17} /> Focus session</h2>
        <FocusDial state={focusState} time={clock(focusState === "saved" ? lastDuration ?? 0 : delta)} />
        <div className="field-grid">
          <label>Category<select disabled={!!timer} value={timer ? timer.categoryId ?? "" : categoryId} onChange={(e) => setCategory(e.target.value)}>{categoryOptions(timer?.categoryId)}</select></label>
          <label>What are you working on? <span className="focus-optional">(optional)</span><input placeholder="e.g. Read a chapter" disabled={!!timer} value={timer ? timer.note : note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></label>
        </div>
        <div className="tracker-actions focus-actions">
          <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="tracker-primary" disabled={!data || action.busy} onClick={() => transition()}>
            {timer?.runningSince ? <Pause size={17} /> : <Play size={17} />} {timer?.runningSince ? "Pause" : timer ? "Resume" : "Start"}
          </motion.button>
          {timer && <motion.button whileTap={{ scale: 0.97 }} disabled={action.busy} onClick={() => transition(true)}><Check size={17} /> Stop & save</motion.button>}
        </div>
      </section>
      <section className="surface-card tracker-card focus-goal"><h2><Target size={17} /> Today’s focus goal</h2>
        <Ring value={todayMs / (goal * 60_000)}><strong><CountUp value={Math.floor(todayMs / 60_000)} suffix="m" /></strong><span>of {goal}m</span></Ring>
      </section>
    </div>
    <GoalProgress />
    <section className="surface-card tracker-card">
      <div className="row-between"><h2>Session history</h2><button disabled={!data} onClick={() => setEditing("new")}>Add session</button></div>
      {editing && <form className="edit-form" key={record?.id ?? "new"} onSubmit={save}>
        <div className="field-grid">
          <label>Start<input name="start" type="datetime-local" required defaultValue={record ? format(new Date(record.startedAt), "yyyy-MM-dd'T'HH:mm") : ""} /></label>
          <label>End<input name="end" type="datetime-local" required defaultValue={record ? format(new Date(record.endedAt), "yyyy-MM-dd'T'HH:mm") : ""} /></label>
          <label>Category<select name="category" defaultValue={record?.categoryId ?? ""}>{categoryOptions(record?.categoryId)}</select></label>
          <label>Note<input name="note" defaultValue={record?.note ?? ""} maxLength={500} /></label>
        </div>
        <div className="tracker-actions"><button disabled={action.busy} className="tracker-primary">Save session</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
      {!data?.sessions.length && <p className="muted">Your saved sessions will appear here.</p>}
      {[...(data?.sessions ?? [])].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map((session) =>
        <div className="tracker-row" key={session.id}>
          <div><strong>{categories.find((c) => c.id === session.categoryId)?.name ?? "Uncategorized"}</strong><p className="muted">{format(new Date(session.startedAt), "MMM d, p")} · {clock(session.durationMs)}{session.note && " · " + session.note}</p></div>
          <div className="tracker-actions"><button onClick={() => setEditing(session)}>Edit</button><button disabled={action.busy} onClick={() => {
            if (window.confirm("Delete this session?")) void action.run(() => trackerRepository.deleteSession(session.id), "Session deleted.");
          }}>Delete</button></div>
        </div>)}
    </section>
  </div>;
}
