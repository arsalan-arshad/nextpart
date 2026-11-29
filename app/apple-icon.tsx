import { markPng } from "@/src/server/og/mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS rounds the corners itself, so fill the square.
  return markPng(180, true);
}
