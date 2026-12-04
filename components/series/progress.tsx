"use client";

import { useEffect, useSyncExternalStore } from "react";
import { parseProgress, progressKey, resolveNext, serializeProgress } from "@/src/lib/progress";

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

/** True on phones and tablets, where opening the video should happen in this tab (the app takes over). */
function isMobileDevice(): boolean {
  const ua = navigator.userAgent;
  return (
    /Android|iPhone|iPad|iPod/i.test(ua) ||
    // iPadOS reports itself as a Mac with a touch screen.
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
  );
}

/** "Up next: part N" banner. Renders nothing without JS or without stored progress. */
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
  // Coming back to this page with the Back button restores it from memory: re-read progress then.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.dispatchEvent(new Event("nextpart:progress"));
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const target = resolveNext(parseProgress(raw), parts);
  if (!target) return null;
  if (target.kind === "caught-up") {
    return (
      <p
        className="mt-6 rounded-2xl bg-tape px-4 py-3 font-semibold text-tape-foreground"
        data-testid="continue"
      >
        You&apos;re all caught up: you&apos;ve watched part {target.position}, the latest.
      </p>
    );
  }
  return (
    <a
      href={`#part-${target.position}`}
      className="mt-6 flex items-center justify-between rounded-2xl bg-tape px-4 py-3 font-semibold text-tape-foreground"
      data-testid="continue"
    >
      <span>Up next: part {target.position}</span>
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
      onClick={(e) => {
        try {
          const previous = parseProgress(window.localStorage.getItem(progressKey(seriesId)));
          window.localStorage.setItem(
            progressKey(seriesId),
            serializeProgress(partId, position, new Date(), previous),
          );
          window.dispatchEvent(new Event("nextpart:progress"));
        } catch {
          // Progress is a convenience; never block the click.
        }
        // On a phone a new tab opens blank while the app launches. Go in this tab instead; Back
        // returns here. On a computer keep the new tab so this page stays open.
        if (isMobileDevice()) {
          e.preventDefault();
          // A redirect endpoint (not a page), so a full navigation is what we want.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = `/api/r/${partId}`;
        }
      }}
    >
      {children}
    </a>
  );
}
