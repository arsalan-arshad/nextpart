"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { STICKER_HEIGHT, STICKER_WIDTH } from "@/src/lib/share-assets";

interface Props {
  canonicalUrl: string;
  shortUrl: string;
  defaultCaption: string;
  qrSvg: string;
  qrPngDataUrl: string;
  stickerSvgPlain: string;
  stickerSvgWithUrl: string;
  fileBase: string;
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function svgToPngUrl(svg: string): Promise<string> {
  const img = new Image();
  img.src = svgDataUri(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = STICKER_WIDTH;
  canvas.height = STICKER_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL("image/png");
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("done");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "done" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}
    </Button>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <code
          className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-2 text-sm"
          data-testid={`link-${label}`}
        >
          {url}
        </code>
        <CopyButton text={url} label={`Copy ${label}`} />
      </div>
    </div>
  );
}

export function ShareKit(p: Props) {
  const [caption, setCaption] = useState(p.defaultCaption);
  const [error, setError] = useState<string | null>(null);

  async function stickerPng(svg: string, name: string) {
    try {
      setError(null);
      download(await svgToPngUrl(svg), name);
    } catch {
      setError("Couldn't make the PNG on this browser. Download the SVG instead.");
    }
  }

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h2 className="text-lg font-medium">Links</h2>
        <LinkRow label="Short link" url={p.shortUrl} />
        <LinkRow label="Full link" url={p.canonicalUrl} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">QR code</h2>
        <p className="text-sm text-muted-foreground">Scans to your short link.</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- generated data URI */}
        <img
          src={p.qrPngDataUrl}
          alt={`QR code for ${p.shortUrl}`}
          className="h-48 w-48 rounded border border-border bg-white"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => download(p.qrPngDataUrl, `${p.fileBase}-qr.png`)}
          >
            Download PNG
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => download(svgDataUri(p.qrSvg), `${p.fileBase}-qr.svg`)}
          >
            Download SVG
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Caption</h2>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          rows={3}
          maxLength={2200}
          aria-label="Caption"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <CopyButton text={caption} label="Copy caption" />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">&ldquo;Next part →&rdquo; sticker</h2>
        <p className="text-sm text-muted-foreground">
          A picture you add to a Story yourself. It isn&apos;t a live Instagram sticker, and nothing
          is posted for you.
        </p>
        {[
          { svg: p.stickerSvgPlain, name: "sticker", title: "Clean (overlay on a Story)" },
          { svg: p.stickerSvgWithUrl, name: "sticker-link", title: "With the short link" },
        ].map((s) => (
          <div key={s.name} className="space-y-2">
            <p className="text-sm font-medium">{s.title}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URI */}
            <img
              src={svgDataUri(s.svg)}
              alt={s.title}
              className="w-full max-w-sm rounded border border-border bg-muted"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => stickerPng(s.svg, `${p.fileBase}-${s.name}.png`)}
              >
                Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => download(svgDataUri(s.svg), `${p.fileBase}-${s.name}.svg`)}
              >
                Download SVG
              </Button>
            </div>
          </div>
        ))}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
