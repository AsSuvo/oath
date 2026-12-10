"use client";

import { useEffect } from "react";
import { ArrowUpRight, Pause, Timer } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useClock } from "@/components/ui/tracker-controls";
import { trackerRepository } from "@/lib/db/repository";
import { playTimerSound } from "@/lib/utils/sound";
import { formatTimer, timerDeadline, timerDisplay, timerSnapshot } from "@/lib/utils/timer";
import { useTrackerStore } from "@/store/tracker-store";

export function ActiveSession() {
  const timer = useTrackerStore((state) => state.data?.timer);
  const sound = useTrackerStore((state) => state.settings.soundEnabled);
  const now = useClock();

  useEffect(() => {
    if (!timer) return;
    const deadline = timerDeadline(timer);
    if (deadline === null) return;

    const timeout = window.setTimeout(async () => {
      try {
        if (await trackerRepository.finishTimer(timerSnapshot(timer, deadline), timer)) {
          if (sound) playTimerSound(true);
          toast.success("Focus target reached. Session saved.");
        }
      } catch {
        toast.error("Couldn’t save your focus session. Open the timer to try again.");
      }
    }, Math.max(0, deadline - Date.now()));

    return () => window.clearTimeout(timeout);
  }, [timer, sound]);

  if (!timer) return null;
  const time = formatTimer(timerDisplay(timer, now ?? Date.parse(timer.startedAt)), !!timer.targetMinutes);
  const running = !!timer.runningSince;
  const Icon = running ? Timer : Pause;

  return (
    <Link href="/timer" className="active-session" data-state={running ? "running" : "paused"}>
      <span className="active-session-label">
        <Icon size={16} aria-hidden="true" />
        {running ? "Focus in progress" : "Session paused"}
      </span>
      <span className="active-session-time">
        {timer.targetMinutes && timer.targetMinutes < 60 ? time.slice(3) : time}
      </span>
      <span className="active-session-caption">{timer.targetMinutes ? "Remaining" : "Elapsed"} <span aria-hidden="true">·</span> Open timer</span>
      <ArrowUpRight className="active-session-arrow" size={19} aria-hidden="true" />
    </Link>
  );
}
