import { lookup } from "node:dns/promises";
import net from "node:net";

/** True for loopback, private, link-local, CGNAT and other non-public addresses. */
export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number) as [number, number];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return true;
    if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
    return (
      v.startsWith("fc") ||
      v.startsWith("fd") ||
      v.startsWith("fe8") ||
      v.startsWith("fe9") ||
      v.startsWith("fea") ||
      v.startsWith("feb")
    );
  }
  return true;
}

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export type FetchedImage = { bytes: Buffer; type: string };

/**
 * Fetch a creator-supplied image URL safely: https only, public addresses only, no redirects,
 * short timeout, size cap, image content types only. Returns null on any problem.
 */
export async function fetchImage(
  url: string,
  opts: { maxBytes?: number; timeoutMs?: number } = {},
): Promise<FetchedImage | null> {
  const maxBytes = opts.maxBytes ?? 2_500_000;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || (u.port && u.port !== "443")) return null;
    const addresses = await lookup(u.hostname, { all: true });
    if (addresses.length === 0 || addresses.some((a) => isPrivateIp(a.address))) return null;

    const res = await fetch(u, {
      redirect: "manual",
      signal: AbortSignal.timeout(opts.timeoutMs ?? 4000),
      headers: {
        accept: "image/*",
        "user-agent": "NextPartBot/1.0 (+https://nextpart.arsalandev.studio)",
      },
    });
    if (!res.ok || !res.body) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (!IMAGE_TYPES.has(type)) return null;
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > maxBytes) return null;

    const chunks: Uint8Array[] = [];
    let total = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      total += chunk.byteLength;
      if (total > maxBytes) return null;
      chunks.push(chunk);
    }
    return { bytes: Buffer.concat(chunks), type };
  } catch {
    return null;
  }
}
