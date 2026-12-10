"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

export function CountUp({ value, suffix = "", decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const number = useMotionValue(0);
  const text = useTransform(number, (current) => current.toFixed(decimals) + suffix);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      number.set(value);
      return;
    }
    const animation = animate(number, value, { duration: 0.45, ease: "easeOut" });
    return () => animation.stop();
  }, [number, reduced, value]);
  return <span aria-label={value.toFixed(decimals) + suffix}><motion.span aria-hidden>{text}</motion.span></span>;
}
