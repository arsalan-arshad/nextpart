import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <article className="space-y-4">
      <h1 className="text-3xl font-semibold">Terms</h1>
      <p className="rounded-md border border-border bg-muted p-3 text-sm">
        Draft. These terms are a short placeholder and have not been reviewed for legal sufficiency.
        They will be completed and checked before launch.
      </p>
      <ul className="list-disc space-y-1 pl-6">
        <li>Creators may only add links to their own videos.</li>
        <li>
          This service is not affiliated with, endorsed by or sponsored by Instagram, TikTok or
          YouTube.
        </li>
        <li>The service is provided as is, while it is in early development.</li>
      </ul>
    </article>
  );
}
