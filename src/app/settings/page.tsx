import { AppearanceSettings } from "./appearance";
import { TrackerSettingsPanel } from "./tracker-settings";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="page-stack">
      <div className="page-heading"><h1>Settings</h1><p>Customize your focus workspace.</p></div>
      <AppearanceSettings />
      <TrackerSettingsPanel />
    </div>
  );
}
