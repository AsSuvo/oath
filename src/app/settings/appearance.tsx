"use client";

import { Check, Moon, Palette, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useTrackerStore } from "@/store/tracker-store";
import type { Accent, TrackerSettings } from "@/types/tracker";

const accents: { value: Accent; label: string; color: string }[] = [
  { value: "violet", label: "Violet", color: "#8761f6" },
  { value: "cyan", label: "Cyan", color: "#20c1eb" },
  { value: "emerald", label: "Emerald", color: "#24c79a" },
];

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

export function AppearanceSettings() {
  const { accent: activeAccent, theme } = useTrackerStore((state) => state.settings);
  const storageStatus = useTrackerStore((state) => state.storageStatus);
  const updateSettings = useTrackerStore((state) => state.updateSettings);
  const [saving, setSaving] = useState(false);

  async function changeAppearance(patch: Partial<Pick<TrackerSettings, "theme" | "accent">>) {
    setSaving(true);
    try {
      await updateSettings(patch);
    } catch {
      toast.error("Couldn’t save your appearance.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface-card appearance-panel" aria-labelledby="appearance-heading">
      <div className="flex items-center gap-3">
        <span className="tile-icon tile-violet"><Palette size={20} /></span>
        <h2 id="appearance-heading" className="section-heading mb-0">Appearance</h2>
      </div>
      <fieldset className="accent-settings" disabled={saving || storageStatus !== "ready"}>
        <legend>Theme</legend>
        <div className="accent-options">
          {themes.map(({ value, label, icon: Icon }) => (
            <motion.button key={value} type="button" className="accent-button" aria-pressed={value === theme}
              whileTap={{ scale: 0.96 }} onClick={() => changeAppearance({ theme: value })}>
              <Icon size={16} aria-hidden="true" />
              {label}
              {theme === value && <Check size={16} aria-hidden="true" />}
            </motion.button>
          ))}
        </div>
      </fieldset>
      <fieldset className="accent-settings" disabled={saving || storageStatus !== "ready"}>
        <legend>Accent color</legend>
        <div className="accent-options">
          {accents.map(({ value, label, color }) => (
            <motion.button key={value} type="button" className="accent-button" aria-pressed={value === activeAccent}
              whileTap={{ scale: 0.96 }} onClick={() => changeAppearance({ accent: value })}>
              <span className="color-preview" style={{ backgroundColor: color }} />
              {label}
              {activeAccent === value && <Check size={16} />}
            </motion.button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
