import { ImageResponse } from "next/og";

/**
 * The NextPart mark as a PNG. `maskable` fills the whole square (the OS crops it) and keeps the
 * artwork inside the safe zone; otherwise the mark has its own rounded corners.
 */
export function markPng(size: number, maskable = false): ImageResponse {
  const inner = maskable ? size * 0.62 : size;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: maskable ? "#3b3bff" : "transparent",
      }}
    >
      <svg width={inner} height={inner} viewBox="0 0 64 64">
        {!maskable && <rect width="64" height="64" rx="16" fill="#3b3bff" />}
        <rect x="13" y="16" width="17" height="32" rx="4.5" fill="#ffffff" opacity="0.5" />
        <rect x="34" y="16" width="17" height="32" rx="4.5" fill="#ffffff" />
        <path d="M39 26.5v11l8-5.5z" fill="#0f1226" />
        <path d="M31 32h3" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>,
    {
      width: size,
      height: size,
      headers: { "cache-control": "public, max-age=86400, s-maxage=604800" },
    },
  );
}
