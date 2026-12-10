"use client";

import { useId } from "react";
import { format } from "date-fns";
import { motion } from "motion/react";
import Link from "next/link";
import { goalPlan, formatMinutes, type GoalPeriod } from "@/lib/stats/goals";
import { useLocalDate } from "@/hooks/use-local-date";
import { useTrackerStore } from "@/store/tracker-store";

function GoalBar({ label, focused, target }: { label: string; focused: number; target: number }) {
  const percent = target ? Math.floor(100 * focused / target) : 0;
  return <div className="goal-meter">
    <div className="row-between"><strong>{label}</strong><span>{formatMinutes(focused)} / {formatMinutes(target)}</span></div>
    {target > 0 ? <div className="goal-track" role="progressbar" aria-label={label} aria-valuenow={Math.min(percent, 100)}
      aria-valuetext={`${formatMinutes(focused)} focused of ${formatMinutes(target)} planned`}>
      <motion.div initial={false} animate={{ width: `${Math.min(percent, 100)}%` }} />
    </div> : <p className="muted">No time planned for this day.</p>}
  </div>;
}

export function GoalProgress({ period, breakdown = false, hideEmpty = false }: { period?: GoalPeriod; breakdown?: boolean; hideEmpty?: boolean }) {
  const today = useLocalDate();
  const data = useTrackerStore((s) => s.data);
  const settings = useTrackerStore((s) => s.settings);
  const headingId = useId();
  if (!today || !data) return null;

  const periods: GoalPeriod[] = period ? [period] : ["Week", "Month"];
  const plans = periods.map((item) => goalPlan(today, item, settings, data.sessions)).filter((plan) => plan.total > 0);

  if (hideEmpty && plans.length === 0) return null;

  return <section className="surface-card tracker-card focus-plans" aria-labelledby={headingId}>
    <div className="row-between">
      <h2 id={headingId}>Focus goals</h2>
      <Link href="/settings#focus-goals" className="text-link">Edit goals</Link>
    </div>
    {plans.length === 0 && <p className="muted">{period ? `Set a ${period === "Week" ? "weekly" : "monthly"} focus goal to track it here.` : "Set a weekly or monthly goal and split it across your days."}</p>}
    {plans.map((plan) => {
      const label = plan.period === "Week" ? "Weekly" : "Monthly";
      return <div className="goal-plan" key={plan.period}>
        <GoalBar label={label + " goal"} focused={plan.focused} target={plan.total} />
        <GoalBar label={"Today · " + label.toLowerCase() + " plan"} focused={plan.today.focused} target={plan.today.target} />
        {breakdown && <details className="goal-breakdown"><summary>Daily breakdown</summary>
          <table><thead><tr><th scope="col">Day</th><th scope="col">Planned</th><th scope="col">Focused</th></tr></thead>
            <tbody>{plan.days.map((day) => <tr key={day.key}>
              <th scope="row">{format(day.date, "EEE, MMM d")}</th><td>{formatMinutes(day.target)}</td><td>{formatMinutes(day.focused)}</td>
            </tr>)}</tbody>
          </table>
        </details>}
      </div>;
    })}
  </section>;
}
