import QRCode from "qrcode";

/** QR for a URL as SVG markup and a 1024px PNG data URL. Encodes only the URL. */
export async function buildQr(url: string): Promise<{ svg: string; pngDataUrl: string }> {
  const options = { errorCorrectionLevel: "M", margin: 2 } as const;
  const [svg, pngDataUrl] = await Promise.all([
    QRCode.toString(url, { ...options, type: "svg" }),
    QRCode.toDataURL(url, { ...options, width: 1024 }),
  ]);
  return { svg, pngDataUrl };
}
