/** Single source for the FAQ page and its structured data. Keep claims in line with docs/CONTEXT.md. */
export const FAQ: readonly { q: string; a: string }[] = [
  {
    q: "What is NextPart?",
    a: "NextPart gives a multi-part series of Reels, TikToks or YouTube Shorts one ordered page. You paste your own links, share a single short link or QR code, and viewers can watch the parts in order and pick up where they left off.",
  },
  {
    q: "Is NextPart an alternative to Instagram Series?",
    a: "It does the same job for creators who do not have it. Meta has been testing a Series feature for episodic Reels, and as of the last public reporting it reached only selected creators in a few countries. NextPart works for any creator, across Instagram, TikTok and YouTube Shorts. It is an independent project, not affiliated with Meta.",
  },
  {
    q: "What happened to Instagram's Link a Reel?",
    a: "Instagram's Link a Reel feature, which let you attach the next part to a Reel, was removed on 28 October 2026. A NextPart page is a place to send viewers to find every part.",
  },
  {
    q: "How do viewers find the next part?",
    a: "Put the short link in your caption or bio, or share the QR code or the Next part sticker in your Stories. The page lists every part in order with a Watch button, and it remembers the last part a viewer opened on their device.",
  },
  {
    q: "Does it work with TikTok and YouTube Shorts?",
    a: "Yes. One series can mix Instagram Reels, TikToks and YouTube Shorts. Only YouTube links fill in the title and cover automatically. For Instagram and TikTok parts you type the title and upload the cover yourself.",
  },
  {
    q: "Do viewers need an account?",
    a: "No. Viewers never need an account. Where they left off is stored in their own browser and is never sent to us.",
  },
  {
    q: "Is NextPart free?",
    a: "Yes. It is free and open source under the AGPL-3.0-or-later licence, and you can self-host it.",
  },
  {
    q: "Does NextPart scrape or import my Instagram account?",
    a: "No. It only shows links that you paste yourself. It does not scrape Instagram, TikTok or YouTube, and it does not host or download video.",
  },
  {
    q: "How do email alerts work?",
    a: "A viewer can follow a series with their email address. They must confirm through a link first, and every email has an unsubscribe link. They get one email when you add a new part. You see only the number of followers, not their addresses.",
  },
  {
    q: "What data do you collect?",
    a: "No IP addresses, email addresses or browser details are stored in the analytics tables. One anonymous first-party cookie lets creators see totals such as unique visitors and clicks per part. See the privacy page for details.",
  },
  {
    q: "Is adult content allowed?",
    a: "No. Nudity, sexual content, and soft or hard porn are prohibited. Anyone can report a series or account from its public page, and reported content is reviewed and removed.",
  },
];
