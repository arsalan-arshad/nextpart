import { appOrigin } from "@/src/config/brand";

/** Absolute Open Graph / Twitter image entry for one of our generated /og/* cards. */
export function ogImage(path: string, alt: string) {
  return { url: `${appOrigin()}${path}`, width: 1200, height: 630, alt };
}
