/** Where a visitor came from. Stored as a short label, never a full address. */
export const SOURCES = [
  "short",
  "qr",
  "instagram",
  "tiktok",
  "youtube",
  "facebook",
  "x",
  "whatsapp",
  "telegram",
  "linkedin",
  "reddit",
  "google",
  "other",
  "direct",
] as const;
export type Source = (typeof SOURCES)[number];

/** Links we create ourselves carry ?src=short or ?src=qr. Nothing else is trusted from the query. */
const OWN_SRC = new Set<string>(["short", "qr"]);

const HOSTS: Array<[Source, RegExp]> = [
  ["instagram", /(^|\.)(instagram\.com|l\.instagram\.com)$/],
  ["tiktok", /(^|\.)tiktok\.com$/],
  ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/],
  ["facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me|l\.facebook\.com|lm\.facebook\.com)$/],
  ["x", /(^|\.)(twitter\.com|x\.com|t\.co)$/],
  ["whatsapp", /(^|\.)(whatsapp\.com|wa\.me)$/],
  ["telegram", /(^|\.)(telegram\.org|t\.me)$/],
  ["linkedin", /(^|\.)(linkedin\.com|lnkd\.in)$/],
  ["reddit", /(^|\.)reddit\.com$/],
  ["google", /(^|\.)google\.[a-z.]+$/],
];

/**
 * Decide the source from our own ?src= marker first (short link, QR), then from the referring
 * site's host. An internal referrer (our own pages) counts as direct.
 */
export function classifySource(input: {
  src?: string | null;
  referrer?: string | null;
  ownHosts?: string[];
}): Source {
  const src = input.src?.toLowerCase();
  if (src && OWN_SRC.has(src)) return src as Source;
  if (!input.referrer) return "direct";
  let host: string;
  try {
    host = new URL(input.referrer).hostname.toLowerCase();
  } catch {
    return "direct";
  }
  if (input.ownHosts?.some((h) => h.toLowerCase() === host)) return "direct";
  for (const [source, re] of HOSTS) if (re.test(host)) return source;
  return "other";
}

export const SOURCE_LABELS: Record<Source, string> = {
  short: "Short link",
  qr: "QR code",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  facebook: "Facebook",
  x: "X (Twitter)",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  linkedin: "LinkedIn",
  reddit: "Reddit",
  google: "Google",
  other: "Other sites",
  direct: "Direct or unknown",
};
