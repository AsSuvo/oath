"use client";

import { CircleCheck, CircleDot, Pause, Timer } from "lucide-react";

export type FocusState = "ready" | "running" | "paused" | "saved";

const status = {
  ready: { label: "Ready to begin", icon: Timer },
  running: { label: "Focusing", icon: CircleDot },
  paused: { label: "Paused", icon: Pause },
  saved: { label: "Session saved", icon: CircleCheck },
};

const units = ["Hours", "Minutes", "Seconds"];

export function FocusDial({ state, time, countdown }: { state: FocusState; time: string; countdown: boolean }) {
  const { label, icon: Icon } = status[state];

  return (
    <div className="focus-dial" data-state={state}>
      <div className="dial-status" role="status"><Icon size={15} aria-hidden="true" />{label}</div>
      <div className="timer-digits">
        <span className="sr-only">{state === "saved" ? "Saved session duration" : countdown ? "Time remaining" : "Elapsed time"} {time}</span>
        {time.split(":").map((value, index) => (
          <div className="timer-unit" key={units[index]} aria-hidden="true">
            <span>{value}</span>
            <small>{units[index]}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
