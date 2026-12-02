import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Cover } from "@/components/series/cover";
import { VerifiedBadge } from "@/components/verified-badge";
import { SiteCredit } from "@/components/series/site-credit";
import { appOrigin, profileUrl } from "@/src/config/brand";
import { JsonLd } from "@/src/lib/jsonld";
import { ogImage } from "@/src/lib/og-meta";
import { getPublicProfile } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string }>;

const load = cache(async (params: Params) => {
  const { handle } = await params;
  return getPublicProfile(decodeURIComponent(handle).replace(/^@/, ""));
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Not found", robots: { index: false } };
  return {
    // A creator page with nothing published is thin content: keep it out of search results.
    ...(data.series.length === 0 ? { robots: { index: false, follow: true } } : {}),
    title: `@${data.handle}`,
    description: `Series by @${data.handle}.`,
    alternates: { canonical: profileUrl(data.handle) },
    openGraph: {
      type: "profile",
      url: profileUrl(data.handle),
      title: `@${data.handle}`,
      images: [
        ogImage(`/og/profile/${encodeURIComponent(data.handle)}`, `@${data.handle} on NextPart`),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `@${data.handle}`,
      images: [`${appOrigin()}/og/profile/${encodeURIComponent(data.handle)}`],
    },
  };
}

export default async function ProfilePage({ params }: { params: Params }) {
  const data = await load(params);
  if (!data) notFound();

  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: profileUrl(data.handle),
          mainEntity: { "@type": "Person", name: `@${data.handle}`, url: profileUrl(data.handle) },
        }}
      />
      <h1 className="wrap-anywhere text-3xl font-semibold">
        @{data.handle} {data.verified && <VerifiedBadge />}
      </h1>
      {data.bio && <p className="mt-2 wrap-anywhere text-muted-foreground">{data.bio}</p>}

      {data.series.length === 0 ? (
        <p className="mt-8 text-muted-foreground">No published series yet.</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {data.series.map((s) => (
            <li key={s.id}>
              <a
                href={`/@${data.handle}/${s.slug}`}
                className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted"
              >
                <Cover src={s.coverUrl} label="▶" className="aspect-video w-24 shrink-0" />
                <div className="min-w-0">
                  <h2 className="wrap-anywhere font-medium leading-snug">{s.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {s.partCount} {s.partCount === 1 ? "part" : "parts"}
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
      <SiteCredit reportHref={`/report?handle=${encodeURIComponent(data.handle)}`} />
    </main>
  );
}
