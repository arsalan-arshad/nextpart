import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { Cover } from "@/components/series/cover";
import { ContinueBanner, WatchLink } from "@/components/series/progress";
import { FollowForm } from "@/components/series/follow-form";
import { VerifiedBadge } from "@/components/verified-badge";
import { SiteCredit } from "@/components/series/site-credit";
import { appOrigin, profileUrl, seriesUrl, shortOrigin } from "@/src/config/brand";
import { JsonLd } from "@/src/lib/jsonld";
import { ogImage } from "@/src/lib/og-meta";
import { pickCover } from "@/src/modules/series/cover";
import { cleanPartTitle } from "@/src/modules/series/part-title";
import { parseVisitorId, VISITOR_COOKIE } from "@/src/lib/visitor";
import { classifySource } from "@/src/modules/analytics";
import { recordPageView } from "@/src/server/analytics-repository";
import { geoFromHeaders } from "@/src/server/geoip";
import { getPublishedSeries } from "@/src/server/series-repository";

// Drafts and unknown slugs are a plain 404 (no "this is a draft" leak).
export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string; slug: string }>;

const load = cache(async (params: Params) => {
  const { handle, slug } = await params;
  return getPublishedSeries(decodeURIComponent(handle).replace(/^@/, ""), slug);
});

const PLATFORM_LABEL: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Not found", robots: { index: false } };
  const url = seriesUrl(data.ownerHandle, data.slug);
  const description = data.description ?? `${data.parts.length} parts, in order.`;
  const image = ogImage(
    `/og/series/${encodeURIComponent(data.ownerHandle)}/${encodeURIComponent(data.slug)}?v=${data.parts.length}-${data.updatedAt.getTime()}`,
    `${data.title}, a series by @${data.ownerHandle}`,
  );
  return {
    title: data.title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title: data.title, description, images: [image] },
    twitter: { card: "summary_large_image", title: data.title, description, images: [image.url] },
  };
}

export default async function SeriesPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ follow?: string; src?: string }>;
}) {
  const data = await load(params);
  const { follow, src } = await searchParams;
  if (!data) notFound();

  // One page_view per visitor per UTC day; runs after the response and can never break it.
  const visitorId = parseVisitorId((await cookies()).get(VISITOR_COOKIE)?.value);
  const requestHeaders = await headers();
  const referrer = requestHeaders.get("referer");
  if (visitorId) {
    after(async () => {
      try {
        const source = classifySource({
          src,
          referrer,
          ownHosts: [new URL(appOrigin()).hostname, new URL(shortOrigin()).hostname],
        });
        const geo = await geoFromHeaders(requestHeaders);
        await recordPageView({ seriesId: data.id, visitorId, referrer, source, ...geo });
      } catch (error) {
        console.error("analytics: page_view failed", error);
      }
    });
  }

  const cover = pickCover(data.coverUrl, data.parts[0]?.thumbnailUrl);

  const pageUrl = seriesUrl(data.ownerHandle, data.slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#page`,
        url: pageUrl,
        name: data.title,
        description: data.description ?? `${data.parts.length} parts, in order.`,
        author: {
          "@type": "Person",
          name: `@${data.ownerHandle}`,
          url: profileUrl(data.ownerHandle),
        },
        isPartOf: { "@type": "WebSite", name: "NextPart", url: appOrigin() },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: data.parts.length,
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: data.parts.map((p) => ({
            "@type": "ListItem",
            position: p.position,
            name: cleanPartTitle(p.title) ?? `Part ${p.position}`,
            url: `${pageUrl}#part-${p.position}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "NextPart", item: appOrigin() },
          {
            "@type": "ListItem",
            position: 2,
            name: `@${data.ownerHandle}`,
            item: profileUrl(data.ownerHandle),
          },
          { "@type": "ListItem", position: 3, name: data.title, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <JsonLd data={jsonLd} />
      <header className="space-y-3">
        {cover && <Cover src={cover} label="" className="aspect-video w-full" />}
        <p className="text-sm">
          <a
            href={`/@${data.ownerHandle}`}
            className="inline-block rounded-full border border-border bg-card px-3 py-1 font-medium hover:bg-muted"
          >
            @{data.ownerHandle}
          </a>
          {data.ownerVerified && <VerifiedBadge className="ml-2" />}
        </p>
        <h1 className="wrap-anywhere text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl">
          {data.title}
        </h1>
        {data.description && (
          <p className="wrap-anywhere whitespace-pre-line text-muted-foreground">
            {data.description}
          </p>
        )}
      </header>

      <ContinueBanner
        seriesId={data.id}
        parts={data.parts.map((p) => ({ id: p.id, position: p.position }))}
      />

      <ol className="mt-6 space-y-4">
        {data.parts.map((part) => (
          <li
            key={part.id}
            id={`part-${part.position}`}
            className="flex scroll-mt-4 gap-3 rounded-2xl border border-border bg-card p-3 target:ring-2 target:ring-primary"
          >
            <Cover
              src={part.thumbnailUrl}
              label={String(part.position)}
              className="w-20 shrink-0 sm:w-24"
            />
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  Part {part.position} · {PLATFORM_LABEL[part.platform] ?? part.platform}
                </p>
                <h2 className="wrap-anywhere font-display text-lg font-bold leading-snug">
                  {cleanPartTitle(part.title) ?? `Part ${part.position}`}
                </h2>
              </div>
              <WatchLink seriesId={data.id} partId={part.id} position={part.position}>
                Watch part {part.position}
              </WatchLink>
            </div>
          </li>
        ))}
      </ol>

      <FollowForm handle={data.ownerHandle} slug={data.slug} state={follow} />
      <SiteCredit
        reportHref={`/report?handle=${encodeURIComponent(data.ownerHandle)}&slug=${encodeURIComponent(data.slug)}`}
      />
    </main>
  );
}
