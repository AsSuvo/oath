"use client";

import { create } from "zustand";
import { defaultSettings } from "@/lib/db/defaults";
import { trackerRepository } from "@/lib/db/repository";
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
      set({ settings: await trackerRepository.getSettings(), storageStatus: "ready" });
    } catch {
      set({ storageStatus: "unavailable" });
    }
  },
  async updateSettings(patch) {
    set({ settings: await trackerRepository.updateSettings(patch) });
  },
}));
