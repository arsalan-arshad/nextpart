export const REPORT_REASONS = [
  { value: "adult_sexual", label: "Adult or sexual content (nudity, soft or hard porn)" },
  { value: "illegal_or_harmful", label: "Illegal, violent or harmful content" },
  { value: "spam_or_scam", label: "Spam or scam" },
  { value: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];
export type ReportTarget = "series" | "profile";

export function isReportReason(value: unknown): value is ReportReason {
  return REPORT_REASONS.some((r) => r.value === value);
}

export function isReportTarget(value: unknown): value is ReportTarget {
  return value === "series" || value === "profile";
}
