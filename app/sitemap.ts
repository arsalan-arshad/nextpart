import type { MetadataRoute } from "next";
import { appOrigin } from "@/src/config/brand";

/** Marketing pages only. Individual series are intentionally not listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = appOrigin();
  return ["", "/privacy", "/terms"].map((path) => ({ url: `${base}${path}` }));
}
