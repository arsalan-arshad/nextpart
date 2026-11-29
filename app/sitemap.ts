import type { MetadataRoute } from "next";
import { appOrigin } from "@/src/config/brand";
import { listSitemapEntries } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

const STATIC = ["", "/how-it-works", "/faq", "/privacy", "/terms"];

/** Marketing pages plus every publicly visible series and creator page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appOrigin();
  const entries: MetadataRoute.Sitemap = STATIC.map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
  try {
    const rows = await listSitemapEntries();
    const latestByHandle = new Map<string, Date>();
    for (const r of rows) {
      entries.push({
        url: `${base}/@${r.handle}/${r.slug}`,
        lastModified: r.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
      const seen = latestByHandle.get(r.handle);
      if (!seen || seen < r.updatedAt) latestByHandle.set(r.handle, r.updatedAt);
    }
    for (const [handle, updatedAt] of latestByHandle) {
      entries.push({ url: `${base}/@${handle}`, lastModified: updatedAt, priority: 0.6 });
    }
  } catch (error) {
    // A database hiccup must not break the sitemap for the static pages.
    console.error("sitemap: could not list series", error);
  }
  return entries;
}
