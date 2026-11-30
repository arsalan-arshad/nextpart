import { isIP } from "node:net";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { readGeo, type Geo } from "@/src/modules/analytics";

type Reader = { get(ip: string): unknown };
const none: Geo = { country: null, city: null };

let readers: Promise<{ v4: Reader; v6: Reader } | null> | null = null;

/** Opens the bundled DB-IP Lite files once, on first use. Failure just means "no location". */
function load() {
  readers ??= (async () => {
    try {
      // Find the data package from the app folder. (require.resolve with a fixed name gets
      // replaced by a number when the app is bundled, which broke this in production.)
      const pkg = ["@ip-location-db", "dbip-city-mmdb"].join("/");
      const dir = `${dirname(createRequire(join(process.cwd(), "package.json")).resolve(`${pkg}/package.json`))}/`;
      const maxmind = await import("maxmind");
      const [v4, v6] = await Promise.all([
        maxmind.open(`${dir}dbip-city-ipv4.mmdb`),
        maxmind.open(`${dir}dbip-city-ipv6.mmdb`),
      ]);
      return { v4: v4 as Reader, v6: v6 as Reader };
    } catch (error) {
      console.error("geoip: could not load location data", error);
      return null;
    }
  })();
  return readers;
}

function privateAddress(ip: string): boolean {
  return (
    /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) ||
    ip === "::1" ||
    /^f[cd][0-9a-f]{2}:/i.test(ip) ||
    /^fe80:/i.test(ip)
  );
}

/** Approximate place for an IP address. The address itself is never returned or stored. */
export async function lookupIp(ip: string | null | undefined): Promise<Geo> {
  const kind = ip ? isIP(ip) : 0;
  if (!ip || !kind || privateAddress(ip)) return none;
  const r = await load();
  if (!r) return none;
  try {
    const rec = (kind === 4 ? r.v4 : r.v6).get(ip) as
      | { country_code?: string; city?: string }
      | null;
    const country = rec?.country_code?.toUpperCase();
    if (!country || !/^[A-Z]{2}$/.test(country)) return none;
    return { country, city: rec?.city ? rec.city.slice(0, 80) : null };
  } catch {
    return none;
  }
}

/** Location for a request: CDN headers when present, otherwise the bundled IP database. */
export async function geoFromHeaders(h: Headers): Promise<Geo> {
  const cdn = readGeo((n) => h.get(n));
  if (cdn.country) return cdn;
  const ip = h.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return lookupIp(ip);
}
