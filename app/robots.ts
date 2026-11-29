import type { MetadataRoute } from "next";
import { appOrigin } from "@/src/config/brand";

const PRIVATE = ["/dashboard", "/api/", "/login", "/follow/", "/admin", "/report"];

/** Search and AI crawlers that are welcome on the public pages (everything not private). */
const CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot",
  "DuckDuckBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      ...CRAWLERS.map((userAgent) => ({ userAgent, allow: ["/", "/og/"], disallow: PRIVATE })),
    ],
    sitemap: `${appOrigin()}/sitemap.xml`,
    host: appOrigin(),
  };
}
