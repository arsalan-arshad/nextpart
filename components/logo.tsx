import { cn } from "@/src/lib/utils";

/** The mark: part 1 (dim frame) leading into part 2 (lit frame with a play triangle). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="NextPart" className={cn("h-8 w-8", className)}>
      <rect width="64" height="64" rx="16" fill="#3b3bff" />
      <rect x="13" y="16" width="17" height="32" rx="4.5" fill="#fff" opacity=".5" />
      <rect x="34" y="16" width="17" height="32" rx="4.5" fill="#fff" />
      <path d="M39 26.5v11l8-5.5z" fill="#0f1226" />
      <path d="M31 32h3" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-xl font-bold tracking-tight">NextPart</span>
    </span>
  );
}
