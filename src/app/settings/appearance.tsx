"use client";

import { Check, Moon, Palette, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useTrackerStore } from "@/store/tracker-store";
import type { Theme } from "@/types/tracker";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

export function AppearanceSettings() {
  const theme = useTrackerStore((state) => state.settings.theme);
  const storageStatus = useTrackerStore((state) => state.storageStatus);
  const updateSettings = useTrackerStore((state) => state.updateSettings);
  const [saving, setSaving] = useState(false);

  async function changeTheme(theme: Theme) {
    setSaving(true);
    try {
      await updateSettings({ theme });
    } catch {
      toast.error("Couldn’t save your appearance.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface-card appearance-panel" aria-labelledby="appearance-heading">
      <div className="flex items-center gap-3">
        <span className="tile-icon tile-theme"><Palette size={20} /></span>
        <h2 id="appearance-heading" className="section-heading mb-0">Appearance</h2>
      </div>
      <fieldset className="theme-settings" disabled={saving || storageStatus !== "ready"}>
        <legend>Theme</legend>
        <div className="theme-options">
          {themes.map(({ value, label, icon: Icon }) => (
            <motion.button key={value} type="button" className="theme-button" aria-pressed={value === theme}
              whileTap={{ scale: 0.96 }} onClick={() => changeTheme(value)}>
              <Icon size={16} aria-hidden="true" />
              {label}
              {theme === value && <Check size={16} aria-hidden="true" />}
            </motion.button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
