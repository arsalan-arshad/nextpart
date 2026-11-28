/* eslint-disable @next/next/no-img-element -- covers are creator-supplied external URLs */
import { cn } from "@/src/lib/utils";

/** Cover image with a neutral placeholder so a missing cover never breaks the layout. */
export function Cover({
  src,
  label,
  className,
}: {
  src: string | null;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex aspect-[9/16] items-center justify-center overflow-hidden rounded-md bg-muted",
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden className="text-2xl font-semibold text-muted-foreground">
          {label}
        </span>
      )}
    </div>
  );
}
