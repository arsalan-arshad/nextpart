"use client";

/* eslint-disable @next/next/no-img-element -- covers are creator-supplied external URLs */
import { useState } from "react";
import { looksLikeImageUrl } from "@/src/modules/series/cover";
import { mediaPath } from "@/src/lib/media";
import { cn } from "@/src/lib/utils";

/**
 * Cover image with a neutral placeholder. A missing, non-image or failing URL falls back
 * to the placeholder instead of showing a broken-image icon.
 */
export function Cover({
  src,
  label,
  className,
}: {
  src: string | null;
  label: string;
  className?: string;
}) {
  // Bucket images load through our own domain first (see src/lib/media.ts), then the saved link.
  const [failed, setFailed] = useState<{ src: string; step: number }>({ src: "", step: 0 });
  const step = failed.src === src ? failed.step : 0;
  const proxied = mediaPath(src);
  const candidates =
    src && looksLikeImageUrl(src) ? [proxied, src].filter((c): c is string => !!c) : [];
  const usable = candidates[step] ?? null;
  return (
    <div
      className={cn(
        "flex aspect-[9/16] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary/20 to-muted",
        className,
      )}
    >
      {usable ? (
        <img
          src={usable}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed({ src: src ?? "", step: step + 1 })}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden className="font-display text-4xl font-extrabold text-primary">
          {label}
        </span>
      )}
    </div>
  );
}
