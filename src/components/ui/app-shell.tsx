"use client";

import { useEffect, useState, type ReactNode } from "react";
import { format } from "date-fns";
import { Activity, CalendarDays, ChartNoAxesColumnIncreasing, CheckCheck, LayoutGrid, Moon, Settings, Sun, Timer } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Toaster, toast } from "sonner";
import { useLocalDate } from "@/hooks/use-local-date";
import { useTrackerStore } from "@/store/tracker-store";

import { observeTracker } from "@/lib/db/repository";
import { HabitReminders } from "@/components/ui/habit-reminders";
import { ActiveSession } from "@/components/ui/active-session";
import { Watcher } from "@/components/watcher/watcher";

const navigation = [
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/timer", label: "Timer", icon: Timer },
  { href: "/habits", label: "Habits", icon: CheckCheck },
  { href: "/stats", label: "Stats", icon: ChartNoAxesColumnIncreasing },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Brand({ mobile = false }: { mobile?: boolean }) {
  return (
    <Link className={mobile ? "mobile-brand brand" : "brand"} href="/">
      <span className="brand-mark" aria-hidden="true" />
      <span>Oath</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const activePage = navigation.find((item) => item.href === pathname);
  const theme = useTrackerStore((state) => state.settings.theme);
  const storageStatus = useTrackerStore((state) => state.storageStatus);
  const loadSettings = useTrackerStore((state) => state.loadSettings);
  const updateSettings = useTrackerStore((state) => state.updateSettings);
  const [savingTheme, setSavingTheme] = useState(false);
  const today = useLocalDate();

  useEffect(() => {
    void loadSettings();
    return observeTracker(useTrackerStore.getState().setData, () => toast.error("Couldn’t read tracker data."));
  }, [loadSettings]);

  async function toggleTheme() {
    setSavingTheme(true);
    try {
      await updateSettings({ theme: theme === "dark" ? "light" : "dark" });
    } catch {
      toast.error("Couldn’t save your appearance.");
    } finally {
      setSavingTheme(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <a className="skip-link" href="#content">Skip to content</a>
        <aside className="sidebar">
          <Brand />
          <nav className="navigation" aria-label="Main navigation">
            {navigation.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="nav-link" aria-current={href === pathname ? "page" : undefined}>
                <Icon size={19} strokeWidth={1.8} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="storage-status">
            <Activity size={15} />
            <span>{storageStatus === "ready" ? "Stored on this device" : storageStatus === "loading" ? "Connecting local storage" : "Local storage unavailable"}</span>
          </div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <p className="breadcrumb"><span>Workspace</span><span aria-hidden>/</span><strong>{activePage?.label ?? "Oath"}</strong></p>
            <Brand mobile />
            <div className="topbar-actions">
              <Watcher />
              {today && <time className="date-pill" dateTime={format(today, "yyyy-MM-dd")}><CalendarDays size={15} /> {format(today, "EEE, MMM d")}</time>}
              <motion.button className="icon-button" type="button" whileTap={{ scale: 0.9 }}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                disabled={storageStatus !== "ready" || savingTheme} onClick={toggleTheme}>
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </motion.button>
            </div>
          </header>
          <main id="content" className="main-content" tabIndex={-1}>
            {storageStatus === "unavailable" && <p className="storage-error" role="alert">Local storage is unavailable. Allow site storage in your browser to save changes.</p>}
            {children}
          </main>
        </div>
        <ActiveSession />
        <HabitReminders />
        <Toaster theme={theme} position="top-right" richColors />
      </div>
    </MotionConfig>
  );
}
