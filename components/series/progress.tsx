"use client";

import { useSyncExternalStore } from "react";
import { parseProgress, progressKey, resolveContinue, serializeProgress } from "@/src/lib/progress";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("nextpart:progress", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("nextpart:progress", callback);
  };
}

function readRaw(seriesId: string): string | null {
  try {
    return window.localStorage.getItem(progressKey(seriesId));
  } catch {
    return null; // storage blocked (private mode / in-app browser)
  }
}

/** "Continue from part N" banner. Renders nothing without JS or without stored progress. */
export function ContinueBanner({
  seriesId,
  parts,
}: {
  seriesId: string;
  parts: { id: string; position: number }[];
}) {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(seriesId),
    () => null,
  );
  const target = resolveContinue(parseProgress(raw), parts);
  if (!target) return null;
  return (
    <a
      href={`#part-${target.position}`}
      className="mt-6 flex items-center justify-between rounded-2xl bg-tape px-4 py-3 font-semibold text-tape-foreground"
      data-testid="continue"
    >
      <span>Continue from part {target.position}</span>
      <span aria-hidden>↓</span>
    </a>
  );
}

/** Watch link: goes through /api/r/:partId and remembers the part on this device. */
export function WatchLink({
  seriesId,
  partId,
  position,
  children,
}: {
  seriesId: string;
  partId: string;
  position: number;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`/api/r/${partId}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={`watch-${position}`}
      className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 sm:w-auto"
      onClick={() => {
        try {
          window.localStorage.setItem(progressKey(seriesId), serializeProgress(partId, position));
          window.dispatchEvent(new Event("nextpart:progress"));
        } catch {
          // Progress is a convenience; never block the click.
        }
      }}
    >
      {children}
    </a>
  );
}
