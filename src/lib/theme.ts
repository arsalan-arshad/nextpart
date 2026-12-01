export const THEME_KEY = "np-theme";
export type ThemeChoice = "light" | "dark" | "system";

export function parseTheme(value: unknown): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system";
}

/**
 * Runs in <head> before first paint so a saved choice never flashes the wrong colours.
 * "system" leaves the attribute off, and the CSS then follows prefers-color-scheme.
 * The choice lives in localStorage only (no cookie, no account).
 */
export const themeInitScript = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
