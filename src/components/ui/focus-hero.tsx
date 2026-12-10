"use client";

import { ArrowRight, Play, Radio } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useTrackerStore } from "@/store/tracker-store";

export function FocusHero() {
  const timer = useTrackerStore((state) => state.data?.timer);
  const reduced = useReducedMotion();
  return <section className="focus-hero" aria-labelledby="focus-heading">
    <motion.div className="focus-hero-halo" aria-hidden
      animate={reduced ? { opacity: 0.6 } : { opacity: [0.45, 0.8, 0.45], scale: [0.96, 1.08, 0.96] }}
      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
    <div className="hero-copy">
      <div className="hero-icon"><Radio size={23} strokeWidth={1.8} /></div>
      <h2 id="focus-heading">Make time <em>for you.</em></h2>
      <p>Pick one thing you want to spend time on.</p>
      <motion.div className="focus-hero-action" whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}>
        <Link className="primary-button" href="/timer">
          <Play size={16} /> {timer?.runningSince ? "Return to session" : timer ? "Resume your session" : "Open focus timer"} <ArrowRight size={16} />
        </Link>
      </motion.div>
    </div>
  </section>;
}
