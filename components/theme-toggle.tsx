"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY, parseTheme, type ThemeChoice } from "@/src/lib/theme";

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Auto" },
];

/** Light / Dark / Auto. Auto follows the device. Saved in localStorage only. */
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(): ThemeChoice {
  try {
    return parseTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return "system"; // storage blocked: stay on Auto
  }
}

/** Light / Dark / Auto. Auto follows the device. Saved in localStorage only. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const choice = useSyncExternalStore(subscribe, read, () => "system" as ThemeChoice);

  function pick(next: ThemeChoice) {
    const root = document.documentElement;
    if (next === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", next);
    try {
      if (next === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage blocked: applies for this visit only */
    }
    listeners.forEach((cb) => cb());
  }

  return (
    <div
      role="group"
      aria-label="Colour theme"
      className={`inline-flex rounded-md border border-border bg-card p-0.5 text-xs ${className}`}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={choice === o.value}
          onClick={() => pick(o.value)}
          className={`min-h-9 rounded px-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
            choice === o.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
