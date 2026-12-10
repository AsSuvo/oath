import { ArrowRight, ChartNoAxesColumnIncreasing, CheckCheck, Target } from "lucide-react";
import Link from "next/link";
import { DashboardTotal } from "@/components/ui/dashboard-totals";

import { GoalProgress } from "@/components/ui/goal-progress";
import { FocusHero } from "@/components/ui/focus-hero";

export default function Dashboard() {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>Dashboard</h1>
        <p>Your focus time, habits, and progress in one place.</p>
      </div>

      <FocusHero />

      <section aria-labelledby="overview-heading">
        <h2 className="section-heading" id="overview-heading">At a glance</h2>
        <div className="overview-grid">
          <Link className="surface-card linked-card" href="/timer">
            <div className="tile-top"><span className="tile-icon tile-violet"><Target size={20} /></span><ArrowRight size={17} className="tile-arrow" /></div>
            <h3>Daily focus goal</h3>
            <DashboardTotal kind="focus" />
          </Link>
          <Link className="surface-card linked-card" href="/habits">
            <div className="tile-top"><span className="tile-icon tile-aqua"><CheckCheck size={20} /></span><ArrowRight size={17} className="tile-arrow" /></div>
            <h3>Habit check-ins</h3>
            <DashboardTotal kind="habits" />
          </Link>
          <Link className="surface-card linked-card" href="/stats">
            <div className="tile-top"><span className="tile-icon tile-blue"><ChartNoAxesColumnIncreasing size={20} /></span><ArrowRight size={17} className="tile-arrow" /></div>
            <h3>Current focus streak</h3>
            <DashboardTotal kind="streak" />
          </Link>
        </div>
      </section>
      <GoalProgress />
    </div>
  );
}
