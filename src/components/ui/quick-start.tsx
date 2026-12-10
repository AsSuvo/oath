"use client";

import { ArrowUpRight, Play } from "lucide-react";
import Link from "next/link";
import { useAction } from "@/components/ui/tracker-controls";
import { startTimer } from "@/lib/db/repository";
import { playTimerSound } from "@/lib/utils/sound";
import { studyCategory } from "@/lib/utils/timer";
import { useTrackerStore } from "@/store/tracker-store";

export function QuickStart() {
  const data = useTrackerStore((state) => state.data);
  const sound = useTrackerStore((state) => state.settings.soundEnabled);
  const action = useAction();
  const category = data && studyCategory(data.categories);

  if (data?.timer) {
    return <Link href="/timer" className="quick-start-button">Open timer <ArrowUpRight size={18} aria-hidden="true" /></Link>;
  }

  return (
    <button className="quick-start-button" type="button" disabled={!data || action.busy}
      onClick={() => void action.run(async () => {
        if (sound) playTimerSound(false);
        await startTimer({ categoryId: category?.id ?? null });
      })}>
      <Play size={18} aria-hidden="true" />
      {data && !category ? "Start timer" : "Start studying"}
    </button>
  );
}
