import type { MetadataRoute } from "next";
import { appOrigin } from "@/src/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/api/", "/login", "/follow/", "/admin", "/report"],
      },
    ],
    sitemap: `${appOrigin()}/sitemap.xml`,
  };
}
