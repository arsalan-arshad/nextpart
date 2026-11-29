"use client";

/* eslint-disable @next/next/no-img-element -- covers are creator-supplied external URLs */
import { useState } from "react";
import { looksLikeImageUrl } from "@/src/modules/series/cover";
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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const usable = src && looksLikeImageUrl(src) && failedSrc !== src ? src : null;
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
          onError={() => setFailedSrc(usable)}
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
