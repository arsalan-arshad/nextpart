import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Report sent", robots: { index: false, follow: false } };

export default function ReportThanksPage() {
  return (
    <article className="mx-auto max-w-xl space-y-3">
      <h1 className="text-3xl font-semibold">Thanks, report received</h1>
      <p className="text-muted-foreground">
        We will review it. Content that breaks the rules is hidden, and repeat offenders lose their
        account.
      </p>
      <Link href="/" className="underline">
        Back to the home page
      </Link>
    </article>
  );
}
