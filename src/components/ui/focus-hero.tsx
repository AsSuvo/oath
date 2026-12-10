"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useTrackerStore } from "@/store/tracker-store";

export function FocusHero() {
  const timer = useTrackerStore((state) => state.data?.timer);

  return (
    <section className="focus-hero" aria-labelledby="focus-heading">
      <div className="hero-copy">
        <h2 id="focus-heading">Make time<br /> <em>for you.</em></h2>
        <p>Pick one thing you want to spend time on.</p>
        <Link className="primary-button" href="/timer">
          {timer?.runningSince ? "Return to session" : timer ? "Resume your session" : "Open focus timer"}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="hero-art" aria-hidden="true" />
    </section>
  );
}
