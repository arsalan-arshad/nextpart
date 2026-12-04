import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/src/lib/jsonld";
import { appOrigin, brand } from "@/src/config/brand";

export const metadata: Metadata = {
  title: "How it works: one link for every part of your series",
  description:
    "Paste your Reel, TikTok and Shorts links, share one short link or QR code, and viewers watch every part in order and continue where they left off.",
  alternates: { canonical: "/how-it-works" },
};

const STEPS = [
  {
    name: "Create a series",
    text: "Sign in with your email, pick a handle, and give your series a title.",
  },
  {
    name: "Paste your part links",
    text: "Add the link to each Reel, TikTok or YouTube Short in order. YouTube links fill in the title and cover for you. For Reels and TikToks you type the title and upload a cover.",
  },
  {
    name: "Publish and share one link",
    text: "Publish the series, then put the short link in your caption or bio, or share the QR code and the Next part sticker in your Stories.",
  },
  {
    name: "Watch the numbers",
    text: "See page views, clicks per part and where viewers drop off. Viewers can follow by email to hear about new parts.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <article className="space-y-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: `How to share a multi-part series with ${brand.name}`,
          url: `${appOrigin()}/how-it-works`,
          step: STEPS.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.name,
            text: s.text,
          })),
        }}
      />
      <h1 className="text-3xl font-semibold">How {brand.name} works</h1>
      <p className="text-muted-foreground">
        Four steps from a pile of links to one page viewers can follow in order.
      </p>
      <ol className="space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.name} className="flex gap-4 rounded-lg border border-border p-4">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              {i + 1}
            </span>
            <div>
              <h2 className="font-medium">{s.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p>
        <Link href="/login" className="underline underline-offset-4">
          Get started
        </Link>{" "}
        or read the{" "}
        <Link href="/faq" className="underline underline-offset-4">
          FAQ
        </Link>
        .
      </p>
    </article>
  );
}
