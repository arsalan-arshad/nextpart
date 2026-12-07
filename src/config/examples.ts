import { shortUrl } from "@/src/config/brand";

/**
 * Real series shown on the landing page. The short codes belong to this deployment, so a
 * self-hosted copy should replace the list (an empty list hides the section).
 */
export const LIVE_EXAMPLES: ReadonlyArray<{ code: string; title: string; by: string }> = [
  { code: "vdjvhhtn", title: "Pallet videos", by: "@pallet.the.robot" },
  { code: "hdtq9akt", title: "Nana dot says", by: "@nanadotsays" },
];

export function liveExamples() {
  return LIVE_EXAMPLES.map((e) => ({ ...e, href: shortUrl(e.code) }));
}

/** Instagram reels that explain the app. Shown as links, nothing from Instagram is embedded. */
export const DEMO_VIDEOS: ReadonlyArray<{ url: string; title: string; by: string }> = [
  {
    url: "https://www.instagram.com/reel/Dggx9XfKUv4",
    title: "Why part 1 gets buried",
    by: "@arsalan.dev",
  },
  {
    url: "https://www.instagram.com/reel/Dgc0EJtog4h/",
    title: "Pallet: every part in one ordered page",
    by: "@pallet.the.robot",
  },
  {
    url: "https://www.instagram.com/reel/Dgc0lZ7NMSA/",
    title: "Nana Dot Says: every part in one page",
    by: "@nanadotsays",
  },
];
