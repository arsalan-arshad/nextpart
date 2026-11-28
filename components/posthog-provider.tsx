"use client";

import posthog from "posthog-js";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Viewer-facing paths (public series, profiles, short links) are never tracked. */
export function isViewerPath(pathname: string): boolean {
  return pathname.startsWith("/@") || pathname.startsWith("/u/") || pathname.startsWith("/s/");
}

let started = false;

/**
 * Site-owner product analytics (marketing, login, dashboard). Off unless
 * NEXT_PUBLIC_POSTHOG_KEY is set. No cookies or localStorage (memory persistence),
 * no autocapture, no session replay, honours Do Not Track.
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || isViewerPath(pathname)) return;
    if (!started) {
      posthog.init(key, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
        persistence: "memory",
        autocapture: false,
        capture_pageview: false,
        disable_session_recording: true,
        respect_dnt: true,
        person_profiles: "identified_only",
      });
      started = true;
    }
    posthog.capture("$pageview", { $current_url: window.location.href });
  }, [pathname]);

  return children;
}
