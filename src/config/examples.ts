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
