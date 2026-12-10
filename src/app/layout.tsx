import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { themeBootstrap } from "@/lib/utils/theme";
import { AppShell } from "@/components/ui/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Oath", template: "%s | Oath" },
  description: "A personal workspace for focus sessions, habits, and progress.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <div className="theme-startup" role="status"><span className="loading-indicator" aria-hidden="true" />Loading Oath…</div>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
