"use client";

import { useEffect, useRef, useState } from "react";
import { subDays } from "date-fns";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { Sparkles } from "lucide-react";
import { claimCelebration } from "@/lib/db/repository";
import { completion, sessionMs } from "@/lib/stats";
import { getMood, type Mood } from "@/lib/stats/mood";
import { localDay } from "@/lib/utils/dates";
import { useClock } from "@/components/ui/tracker-controls";
import { useTrackerStore } from "@/store/tracker-store";

const messages = ["I’m watching. Keep going.", "Stay with the task a little longer.", "Save that YouTube tab for your break."];
const shades: Record<Mood, string> = { idle: "#a89afa", watching: "#88beff", happy: "#68e6b5", angry: "#ff927d", sleepy: "#adb1d2" };

export function Watcher() {
  const now = useClock();
  const data = useTrackerStore((s) => s.data);
  const settings = useTrackerStore((s) => s.settings);
  const reduced = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const [message, setMessage] = useState("");
  const [reviewYesterday, setReviewYesterday] = useState(true);
  const dataReady = data !== null;
  const origin = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const eyeX = useSpring(x, { stiffness: 160, damping: 20 });
  const eyeY = useSpring(y, { stiffness: 160, damping: 20 });
  const date = now === null ? null : new Date(now);
  const day = date ? localDay(date) : null;
  const percent = data && day ? completion(data, day).percent : null;
  const yesterday = data && date ? completion(data, localDay(subDays(date, 1))).percent : null;
  const mood = date && data ? getMood({
    ...settings, threshold: settings.successThreshold, habitCompletion: percent, now: date,
    isTimerRunning: !!data.timer?.runningSince, hasSessionToday: data.sessions.some((session) => sessionMs(session, date) > 0),
    missedYesterday: reviewYesterday && yesterday !== null && yesterday < settings.successThreshold,
  }) : "idle";

  useEffect(() => {
    if (!dataReady) return;
    const hide = window.setTimeout(() => setReviewYesterday(false), 12_000);
    return () => clearTimeout(hide);
  }, [dataReady]);

  useEffect(() => {
    if (reduced) return;
    let next: number;
    let reopen: number;
    function schedule() {
      next = window.setTimeout(() => {
        setBlink(true);
        reopen = window.setTimeout(() => setBlink(false), 135);
        schedule();
      }, 3000 + Math.random() * 5000);
    }
    schedule();
    return () => { clearTimeout(next); clearTimeout(reopen); };
  }, [reduced]);

  useEffect(() => {
    if (mood !== "watching") return;
    let timer: number;
    let hide: number;
    function schedule() {
      timer = window.setTimeout(() => {
        setMessage(messages[Math.floor(Math.random() * messages.length)]);
        hide = window.setTimeout(() => setMessage(""), 6500);
        schedule();
      }, (5 + Math.random() * 10) * 60_000);
    }
    schedule();
    return () => { clearTimeout(timer); clearTimeout(hide); setMessage(""); };
  }, [mood]);

  useEffect(() => {
    if (reduced) return;
    function follow(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const rect = origin.current?.getBoundingClientRect();
      if (!rect) return;
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height * 0.43);
      const distance = Math.max(52, Math.hypot(dx, dy));
      x.set(6.5 * dx / distance);
      y.set(6.5 * dy / distance);
    }
    function centerEyes() {
      x.set(0);
      y.set(0);
    }
    window.addEventListener("pointermove", follow, { passive: true });
    document.documentElement.addEventListener("pointerleave", centerEyes);
    window.addEventListener("blur", centerEyes);
    return () => {
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", centerEyes);
      window.removeEventListener("blur", centerEyes);
      centerEyes();
    };
  }, [reduced, x, y]);

  useEffect(() => {
    if (!day || percent === null || percent < settings.successThreshold) return;
    void claimCelebration(day).then(async (claimed) => {
      if (claimed && !reduced) {
        const { default: confetti } = await import("canvas-confetti");
        await confetti({ particleCount: 85, spread: 80, origin: { y: 0.72 }, disableForReducedMotion: true });
      }
    }).catch(() => {});
  }, [day, percent, reduced, settings.successThreshold]);

  if (!data || !date) return null;
  const label = mood === "watching" ? message : mood === "happy" ? "Habit goal reached!" : mood === "angry"
    ? "You can do better. Start with one check-in." : mood === "sleepy" ? "A short focus session still counts." : "";
  return <>
    <AnimatePresence>{["watching","happy","angry"].includes(mood) && <motion.div key={mood} aria-hidden className="watcher-glow"
      style={{ boxShadow: `inset 0 0 70px ${shades[mood]}24` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
    <div className="watcher">
      <AnimatePresence>{label && <motion.p className="watcher-bubble" key={label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{label}</motion.p>}</AnimatePresence>
      <motion.div ref={origin} className="watcher-face" role="img" aria-label={`Watcher mood: ${mood}`}
        variants={{ idle: { y: [0,-4,0] }, watching: { y: [0,-2,0] }, happy: { y: [0,-12,0] }, angry: { x: [0,-3,3,0] }, sleepy: { y: [0,2,0] } }}
        animate={reduced ? { x: 0, y: 0 } : mood}
        transition={{ duration: mood === "angry" ? 0.3 : mood === "happy" ? 0.7 : 3, repeat: mood === "happy" || mood === "angry" ? 2 : Infinity, repeatDelay: 1 }}
        style={{ color: shades[mood] }}>
        {mood === "happy" && <Sparkles className="watcher-sparkles" size={19} />}
        <svg viewBox="0 0 104 70" aria-hidden="true">
          <rect x="3" y="4" width="98" height="62" rx="23" fill="var(--watcher-fill)" stroke="currentColor" strokeWidth="1.7" />
          {[32, 72].map((cx) => <motion.g key={cx} style={{ transformOrigin: `${cx}px 31px` }} animate={{ scaleY: blink && !reduced ? 0.1 : mood === "sleepy" ? 0.32 : 1 }}>
            <ellipse cx={cx} cy="30" rx="13" ry="16" fill="currentColor" />
            <motion.circle cx={cx} cy="30" r="6.5" fill="#141626" style={{ x: eyeX, y: eyeY }} />
          </motion.g>)}
          {mood === "angry" || mood === "watching" ? <path d="m19 15 23 10m20 0 23-10" fill="none" stroke="#171425" strokeWidth="4" /> : null}
          <ellipse cx="21" cy="48" rx="6" ry="2.8" fill="#ff88be" opacity="0.75" />
          <ellipse cx="83" cy="48" rx="6" ry="2.8" fill="#ff88be" opacity="0.75" />
          <motion.path animate={{ d: mood === "happy" ? "M43 49 Q52 61 61 49" : mood === "angry" ? "M43 55 Q52 44 61 55" : "M43 52 Q52 55 61 52" }}
            fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </motion.div>
    </div>
  </>;
}
