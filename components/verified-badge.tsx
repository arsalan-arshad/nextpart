export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span
      title="This creator proved they own the linked social account."
      className={`inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 align-middle text-xs font-medium text-primary ${className}`}
    >
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
        <path d="M6.5 11.2 3.3 8l1.1-1.1 2.1 2.1 5-5L12.6 5z" />
      </svg>
      Verified
    </span>
  );
}
