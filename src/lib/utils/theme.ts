import type { Theme } from "@/types/tracker";

const themeKey = "oath.theme";

// Run before the app paints. IndexedDB remains the source of truth.
export const themeBootstrap = `(() => {
  const root = document.documentElement;
  try {
    const theme = localStorage.getItem(${JSON.stringify(themeKey)});
    if (theme === "light" || theme === "dark") {
      root.dataset.theme = theme;
      return;
    }
  } catch {}
  root.dataset.themePending = "";
  setTimeout(() => { delete root.dataset.themePending; }, 4000);
})();`;

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  delete root.dataset.themePending;
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // The current page still uses the saved IndexedDB theme.
  }
}
