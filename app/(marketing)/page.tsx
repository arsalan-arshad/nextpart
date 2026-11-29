import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { appOrigin, brand, githubUrl } from "@/src/config/brand";
import { JsonLd } from "@/src/lib/jsonld";
import { ogImage } from "@/src/lib/og-meta";
import { auth } from "@/src/server/auth";

export const metadata: Metadata = {
  title: { absolute: `${brand.name}: ${brand.tagline}` },
  description: brand.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: brand.name,
    description: brand.description,
    images: [ogImage("/og/default", `${brand.name}: ${brand.tagline}`)],
  },
};

export const dynamic = "force-dynamic";

const BENEFITS = [
  {
    title: "Parts in order, on any platform",
    body: "One page lists every part with a cover and a Watch button. Mix Instagram Reels, TikToks and YouTube Shorts in the same series.",
  },
  {
    title: "A short link and a QR code",
    body: "Put one link in your caption, or print the QR. You also get a “Next part →” sticker image to add to your Stories.",
  },
  {
    title: "Email follow and drop-off numbers",
    body: "Viewers can follow a series and get one email when you add a part. You see views, clicks per part and where people stop.",
  },
] as const;

const MOCK_PARTS = [
  { n: 1, title: "The setup", platform: "Instagram" },
  { n: 2, title: "It gets worse", platform: "TikTok" },
  { n: 3, title: "The fix", platform: "YouTube" },
] as const;

export default async function HomePage() {
  const session = await auth();
  const cta = session?.user
    ? { href: "/dashboard", label: "Open your dashboard" }
    : { href: "/login", label: "Get started" };

  return (
    <div className="space-y-16 pt-8 sm:pt-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              "@id": `${appOrigin()}/#website`,
              name: brand.name,
              url: appOrigin(),
              description: brand.description,
            },
            {
              "@type": "SoftwareApplication",
              name: brand.name,
              url: appOrigin(),
              description: brand.description,
              applicationCategory: "MultimediaApplication",
              operatingSystem: "Web",
              isAccessibleForFree: true,
              license: "https://www.gnu.org/licenses/agpl-3.0.html",
              codeRepositoryUrl: githubUrl(),
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              author: { "@type": "Person", name: brand.author, url: brand.authorSite },
            },
          ],
        }}
      />
      <section className="space-y-5">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Make sure viewers can always find part 2.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          {brand.name} gives your multi-part Reels, TikToks and Shorts one ordered page. Share a
          single link, and viewers can watch in order and pick up where they left off.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild size="lg">
            <Link href={cta.href}>{cta.label}</Link>
          </Button>
          <a
            href={githubUrl()}
            rel="noopener noreferrer"
            className="text-sm underline underline-offset-4"
          >
            View the source on GitHub
          </a>
        </div>
        <p className="text-sm text-muted-foreground">
          Free and open source. Sign in with your email, no password.
        </p>
      </section>

      <section
        aria-labelledby="mock-title"
        className="rounded-xl border border-border bg-muted/40 p-4 sm:p-6"
      >
        <h2 id="mock-title" className="sr-only">
          Example series page
        </h2>
        <div className="mx-auto max-w-sm space-y-3 rounded-lg border border-border bg-background p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">@yourhandle</p>
          <p className="text-xl font-semibold">Example: a three-part story</p>
          <ol className="space-y-2">
            {MOCK_PARTS.map((p) => (
              <li key={p.n} className="flex items-center gap-3 rounded-md border border-border p-2">
                <span
                  aria-hidden
                  className="flex h-14 w-9 shrink-0 items-center justify-center rounded bg-muted text-sm font-semibold"
                >
                  {p.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted-foreground">
                    Part {p.n} · {p.platform}
                  </span>
                  <span className="block truncate text-sm font-medium">{p.title}</span>
                </span>
                <span
                  aria-hidden
                  className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground"
                >
                  Watch
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          An illustration, not a real series.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Why this exists</h2>
        <p className="max-w-2xl text-muted-foreground">
          Instagram&apos;s &ldquo;Link a Reel&rdquo; feature, which let you attach the next part to
          a Reel, was removed on 28 October 2026. Meta has been testing a Series feature for
          episodic Reels, but as of the last public reporting it reached only selected creators in a
          few countries, and not most of the places this was built for. {brand.name} works for any
          creator, across platforms.
        </p>
      </section>

      <section aria-labelledby="benefits" className="space-y-4">
        <h2 id="benefits" className="text-2xl font-semibold">
          What you get
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {BENEFITS.map((b) => (
            <li key={b.title} className="rounded-lg border border-border p-4">
              <h3 className="font-medium">{b.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{b.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Honest limits</h2>
        <ul className="list-disc space-y-1 pl-6 text-muted-foreground">
          <li>
            You paste the links to your own videos. {brand.name} doesn&apos;t scrape Instagram or
            anyone&apos;s account.
          </li>
          <li>
            Titles and covers are fetched from official public previews when available; otherwise
            you enter them.
          </li>
          <li>
            It isn&apos;t an Instagram, TikTok or YouTube product and has no affiliation with them.
            Watching happens on their apps.
          </li>
          <li>
            Viewers need no account. Where they left off is remembered only in their own browser.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-border p-6 text-center">
        <h2 className="text-2xl font-semibold">Ready for part 2?</h2>
        <div className="mt-4">
          <Button asChild size="lg">
            <Link href={cta.href}>{cta.label}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
