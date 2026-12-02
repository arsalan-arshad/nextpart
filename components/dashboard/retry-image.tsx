"use client";

import { useEffect, useState } from "react";
import { mediaPath } from "@/src/lib/media";

const DELAYS_MS = [800, 1600, 2500, 4000];

/**
 * A small editor preview that tries again when the image is not there yet. Right after an upload,
 * Cloudflare can still hold an old "not found" for the same link for a few seconds. Retrying with
 * a throwaway ?r= value asks the storage directly, so the creator sees the cover straight away.
 * The saved link is never changed.
 */
export function RetryImage({ src, className }: { src: string; className?: string }) {
  const [state, setState] = useState({ src, tries: 0, failed: false });
  // New link from the parent: start over. (Adjust state while rendering, not in an effect.)
  if (state.src !== src) setState({ src, tries: 0, failed: false });

  useEffect(() => {
    if (!state.failed) return;
    const delay = DELAYS_MS[state.tries];
    if (delay === undefined) return;
    const t = setTimeout(
      () => setState((s) => ({ ...s, tries: s.tries + 1, failed: false })),
      delay,
    );
    return () => clearTimeout(t);
  }, [state.failed, state.tries]);

  const base = mediaPath(src) ?? src;
  const shown =
    state.tries === 0 ? base : `${base}${base.includes("?") ? "&" : "?"}r=${state.tries}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={shown}
      alt=""
      className={className}
      onError={() => setState((s) => ({ ...s, failed: true }))}
    />
  );
}
