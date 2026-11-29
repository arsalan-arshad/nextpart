import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { REPORT_REASONS } from "@/src/modules/moderation";
import { findReportTarget } from "@/src/server/moderation-repository";

export const metadata: Metadata = { title: "Report", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string; slug?: string; error?: string }>;
}) {
  const { handle, slug, error } = await searchParams;
  if (!handle) notFound();
  const target = await findReportTarget(handle, slug ?? null);
  if (!target) notFound();

  return (
    <article className="mx-auto max-w-xl space-y-5">
      <h1 className="text-3xl font-semibold">
        Report {target.targetType === "series" ? "a series" : "an account"}
      </h1>
      <p className="text-muted-foreground">
        You are reporting <strong className="text-foreground">{target.label}</strong>. Adult or
        sexual content (nudity, soft or hard porn) is not allowed here. We review every report and
        remove what breaks the rules. You do not need an account.
      </p>
      <form method="post" action="/api/report" className="space-y-5">
        <input type="hidden" name="handle" value={handle} />
        {slug && <input type="hidden" name="slug" value={slug} />}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">What is wrong?</legend>
          {REPORT_REASONS.map((r, i) => (
            <label key={r.value} className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name="reason"
                value={r.value}
                required
                defaultChecked={i === 0}
                className="mt-1"
              />
              <span>{r.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="space-y-2">
          <Label htmlFor="note">Details (optional)</Label>
          <textarea
            id="note"
            name="note"
            maxLength={1000}
            rows={4}
            className="w-full rounded-md border border-border bg-background p-2 text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact">Your email, only if you want a reply (optional)</Label>
          <input
            id="contact"
            name="contact"
            type="email"
            maxLength={200}
            autoComplete="email"
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
        {/* Honeypot: real people never see or fill this. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error === "limited"
              ? "Too many reports from this connection. Try again later."
              : "Check the form and try again."}
          </p>
        )}
        <Button type="submit">Send report</Button>
      </form>
    </article>
  );
}
