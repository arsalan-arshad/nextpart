import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { appOrigin, brand, githubUrl } from "@/src/config/brand";
import { DEMO_VIDEOS, liveExamples } from "@/src/config/examples";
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
    <div className="space-y-20 pt-4 sm:pt-10">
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
      <section className="space-y-8">
        <div className="space-y-5">
          <h1 className="font-display text-balance text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl">
            Make sure viewers can always find part 2.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            {brand.name} gives your multi-part Reels, TikToks and Shorts one ordered page. Share a
            single link, and viewers can watch in order and pick up where they left off.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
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
        </div>

        <figure aria-labelledby="strip-caption" className="relative max-w-md pt-4">
          <ol className="grid grid-cols-3 gap-3 sm:gap-5">
            {MOCK_PARTS.map((p) => (
              <li
                key={p.n}
                className={`relative flex aspect-[9/16] flex-col justify-between rounded-2xl border p-3 sm:p-4 ${
                  p.n === 3
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border bg-card"
                }`}
              >
                <span className="font-display text-6xl font-extrabold leading-none sm:text-8xl">
                  {p.n}
                </span>
                <span className="space-y-0.5">
                  <span className="block text-xs opacity-70">{p.platform}</span>
                  <span className="block text-sm font-semibold leading-tight sm:text-base">
                    {p.title}
                  </span>
                </span>
                {p.n === 3 && (
                  <span className="absolute -top-3 right-1 rotate-3 rounded-full bg-tape px-2.5 py-1 text-[11px] font-bold text-tape-foreground shadow-sm sm:right-2 sm:text-xs">
                    Next part
                  </span>
                )}
              </li>
            ))}
          </ol>
          <figcaption id="strip-caption" className="mt-3 text-xs text-muted-foreground">
            An illustration, not a real series.
          </figcaption>
        </figure>

        {liveExamples().length > 0 && (
          <div className="max-w-md space-y-3" aria-labelledby="examples-heading">
            <h2 id="examples-heading" className="text-lg font-bold">
              Live examples
            </h2>
            <ul className="space-y-2">
              {liveExamples().map((e) => (
                <li key={e.code}>
                  <a
                    href={e.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted"
                  >
                    <span className="min-w-0">
                      <span className="wrap-anywhere block font-semibold">{e.title}</span>
                      <span className="wrap-anywhere block text-sm text-muted-foreground">
                        {e.by}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-medium">Open</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Real series with real parts. This is what your viewers see.
            </p>
          </div>
        )}

        {DEMO_VIDEOS.length > 0 && (
          <div className="max-w-md space-y-3" aria-labelledby="demos-heading">
            <h2 id="demos-heading" className="text-lg font-bold">
              Demo videos
            </h2>
            <ul className="space-y-2">
              {DEMO_VIDEOS.map((v) => (
                <li key={v.url}>
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted"
                  >
                    <span className="min-w-0">
                      <span className="wrap-anywhere block font-semibold">{v.title}</span>
                      <span className="wrap-anywhere block text-sm text-muted-foreground">
                        {v.by}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-medium">Watch on Instagram</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-3xl font-bold">Why this exists</h2>
        <p className="max-w-2xl leading-relaxed text-muted-foreground">
          Instagram&apos;s &ldquo;Link a Reel&rdquo; feature, which let you attach the next part to
          a Reel, was removed on 28 October 2026. Meta has been testing a Series feature for
          episodic Reels, but as of the last public reporting it reached only selected creators in a
          few countries, and not most of the places this was built for. {brand.name} works for any
          creator, across platforms.
        </p>
      </section>

      <section aria-labelledby="benefits" className="space-y-2">
        <h2 id="benefits" className="text-3xl font-bold">
          What you get
        </h2>
        <ul className="divide-y divide-border border-y border-border">
          {BENEFITS.map((b) => (
            <li key={b.title} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
              <h3 className="font-display text-lg font-bold">{b.title}</h3>
              <p className="max-w-xl leading-relaxed text-muted-foreground">{b.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-3xl font-bold">Honest limits</h2>
        <ul className="list-disc space-y-2 pl-6 leading-relaxed text-muted-foreground">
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

      <section className="rounded-3xl bg-foreground px-6 py-10 text-center text-background">
        <h2 className="text-3xl font-bold sm:text-4xl">Ready for part 2?</h2>
        <div className="mt-5">
          <Button asChild size="lg" className="bg-tape text-tape-foreground hover:opacity-90">
            <Link href={cta.href}>{cta.label}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
