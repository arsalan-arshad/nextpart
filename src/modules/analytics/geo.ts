export interface Geo {
  /** ISO 3166-1 alpha-2, upper case. */
  country: string | null;
  city: string | null;
}

const CITY_MAX = 80;

/**
 * Read the visitor's approximate location from Cloudflare's headers. We never see or store the
 * IP address. Without Cloudflare in front (or with the location transform off) this is empty.
 * XX = unknown and T1 = Tor are treated as no data.
 */
export function readGeo(get: (name: string) => string | null): Geo {
  const raw = get("cf-ipcountry")?.trim().toUpperCase() ?? "";
  const country = /^[A-Z]{2}$/.test(raw) && raw !== "XX" && raw !== "T1" ? raw : null;
  let city = get("cf-ipcity")?.trim() ?? "";
  try {
    city = decodeURIComponent(city);
  } catch {
    /* keep as sent */
  }
  city = city.replace(/[\x00-\x1f\x7f]/g, "").slice(0, CITY_MAX);
  return { country, city: country && city ? city : null };
}

/** "Lahore, PK", "PK" or "Unknown". */
export function formatPlace(country: string | null, city: string | null): string {
  if (country && city) return `${city}, ${country}`;
  return country ?? "Unknown";
}
