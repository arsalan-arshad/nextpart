import { ImageResponse } from "next/og";
import { fetchImage } from "@/src/server/safe-fetch";

export const OG_SIZE = { width: 1200, height: 630 } as const;
const CACHE = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

/** Satori renders jpeg/png/gif; webp covers are skipped (the card still looks complete). */
async function embeddable(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  const img = await fetchImage(url, { maxBytes: 1_500_000, timeoutMs: 3000 });
  if (!img || !["image/jpeg", "image/png", "image/gif"].includes(img.type)) return null;
  return `data:${img.type};base64,${img.bytes.toString("base64")}`;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export async function renderCard(input: {
  kicker: string;
  title: string;
  subtitle: string;
  parts?: number;
  imageUrl?: string | null;
}): Promise<ImageResponse> {
  const image = await embeddable(input.imageUrl);
  const chips = Math.min(Math.max(input.parts ?? 0, 0), 5);
  const titleSize = input.title.length > 48 ? 60 : input.title.length > 28 ? 72 : 88;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "linear-gradient(135deg, #0b0b10 0%, #1b1530 55%, #2a1650 100%)",
        color: "#ffffff",
        padding: 64,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "#ffffff",
              color: "#1b1530",
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            ▶
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
            NextPart
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#b9a8ff" }}>{input.kicker}</div>
          <div
            style={{
              display: "flex",
              fontSize: titleSize,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            {clip(input.title, 70)}
          </div>
          <div style={{ display: "flex", fontSize: 32, color: "#c9c9d6" }}>
            {clip(input.subtitle, 90)}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {Array.from({ length: chips }, (_, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 52,
                padding: "0 22px",
                borderRadius: 26,
                background: i === 0 ? "#ffffff" : "rgba(255,255,255,0.14)",
                color: i === 0 ? "#1b1530" : "#ffffff",
                fontSize: 26,
                fontWeight: 600,
              }}
            >
              {`Part ${i + 1}`}
            </div>
          ))}
          {(input.parts ?? 0) > chips && (
            <div
              style={{ display: "flex", fontSize: 26, color: "#c9c9d6" }}
            >{`+${(input.parts ?? 0) - chips} more`}</div>
          )}
          {!chips && (
            <div style={{ display: "flex", fontSize: 26, color: "#c9c9d6" }}>
              nextpart.arsalandev.studio
            </div>
          )}
        </div>
      </div>

      {image && (
        <div style={{ display: "flex", alignItems: "center", marginLeft: 48 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            width={300}
            height={500}
            style={{
              width: 300,
              height: 500,
              objectFit: "cover",
              borderRadius: 28,
              border: "4px solid rgba(255,255,255,0.25)",
            }}
          />
        </div>
      )}
    </div>,
    { ...OG_SIZE, headers: { "cache-control": CACHE } },
  );
}
