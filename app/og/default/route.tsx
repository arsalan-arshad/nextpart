import { brand } from "@/src/config/brand";
import { renderCard } from "@/src/server/og/card";

export const dynamic = "force-static";

export async function GET() {
  return renderCard({
    kicker: "Free and open source",
    title: brand.tagline,
    subtitle: "One link for every part. Share it, and viewers always find the next one.",
  });
}
