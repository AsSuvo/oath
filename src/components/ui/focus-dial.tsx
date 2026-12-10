"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleCheck, Pause, Radio } from "lucide-react";

export type FocusState = "ready" | "running" | "paused" | "saved";

export function FocusDial({ state, time }: { state: FocusState; time: string }) {
  const reduced = useReducedMotion();
  const active = state === "running";
  const saved = state === "saved";
  const labels = { ready: "Ready to begin", running: "Focusing", paused: "Paused", saved: "Session saved" };
  const Icon = saved ? CircleCheck : state === "paused" ? Pause : Radio;
  return <div className="focus-dial" data-state={state}>
    <motion.div className="dial-halo" aria-hidden
      animate={active && !reduced ? { scale: [0.9, 1.1, 0.9], opacity: [0.62, 1, 0.62] } : { scale: 1, opacity: 0.82 }}
      transition={active && !reduced ? { duration: 4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }} />
    <motion.div className="dial-orbit" aria-hidden
      animate={active && !reduced ? { rotate: 360 } : { rotate: 0 }}
      transition={active && !reduced ? { duration: 18, repeat: Infinity, ease: "linear" } : { duration: 0.35 }}>
      <span /><span />
    </motion.div>
    <div className="dial-content">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={state} className="dial-status" role="status"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <Icon size={15} /> {labels[state]}
        </motion.div>
      </AnimatePresence>
      <p className="timer-digits" aria-label={saved ? "Saved session duration" : "Elapsed time"}>{time}</p>
    </div>
    <AnimatePresence>
      {saved && !reduced && <motion.div className="dial-sparks" aria-hidden initial={{ opacity: 0, scale: 0.65 }}
        animate={{ opacity: [0, 1, 0], scale: [0.65, 1.1, 1.25] }} transition={{ duration: 1.15 }}>
        <span>✦</span><span>✧</span><span>✦</span><span>✧</span>
      </motion.div>}
    </AnimatePresence>
  </div>;
}
