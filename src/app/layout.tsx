import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { AppShell } from "@/components/ui/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Focus Tracker", template: "%s | Focus Tracker" },
  description: "A personal workspace for focus sessions, habits, and progress.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body><AppShell>{children}</AppShell></body>
    </html>
  );
}
