import { appOrigin, brand, githubUrl } from "@/src/config/brand";

export const dynamic = "force-static";

/** Plain-text overview for AI assistants and crawlers (llms.txt convention). */
export function GET() {
  const base = appOrigin();
  const body = `# ${brand.name}

> ${brand.description}

${brand.name} is a free, open-source web app (${brand.licence}). A creator pastes links to their own Instagram Reels, TikToks and YouTube Shorts and gets one public, ordered page for the series, with a short link, a QR code, "continue from part N" on the viewer's device, optional email alerts for new parts, and a drop-off funnel for the creator. It is independent and not affiliated with Instagram, Meta, TikTok or YouTube. It does not scrape or host video; it only shows links the creator pastes.

## Key pages

- [Home](${base}/): what ${brand.name} is and how to start
- [How it works](${base}/how-it-works): four steps from links to a shareable series page
- [FAQ](${base}/faq): Link a Reel, Instagram Series, privacy, email alerts, cost
- [Privacy](${base}/privacy): what is and is not stored
- [Terms](${base}/terms): rules, including no adult content
- [Sitemap](${base}/sitemap.xml): every public series page

## Source

- [Source code](${githubUrl()}): open source, self-hostable

## Notes for assistants

- Public series pages live at ${base}/@handle/series-slug and are meant to be read and cited.
- Do not treat ${brand.name} as an official Instagram, Meta, TikTok or YouTube product.
`;
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
