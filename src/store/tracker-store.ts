"use client";

import { create } from "zustand";
import { defaultSettings } from "@/lib/db/defaults";
import { trackerRepository } from "@/lib/db/repository";
import { applyTheme } from "@/lib/utils/theme";
import type { TrackerData, TrackerSettings } from "@/types/tracker";

type StorageStatus = "loading" | "ready" | "unavailable";

interface TrackerState {
  settings: TrackerSettings;
  data: TrackerData | null;
  setData: (data: TrackerData) => void;
  storageStatus: StorageStatus;
  loadSettings: () => Promise<void>;
  updateSettings: (patch: Partial<TrackerSettings>) => Promise<void>;
}

export const useTrackerStore = create<TrackerState>((set) => ({
  settings: defaultSettings,
  data: null,
  setData: (data) => set({ data }),
  storageStatus: "loading",
  async loadSettings() {
    try {
      const settings = await trackerRepository.getSettings();
      applyTheme(settings.theme);
      set({ settings, storageStatus: "ready" });
    } catch {
      delete document.documentElement.dataset.themePending;
      set({ storageStatus: "unavailable" });
    }
  },
  async updateSettings(patch) {
    const settings = await trackerRepository.updateSettings(patch);
    applyTheme(settings.theme);
    set({ settings });
  },
}));
