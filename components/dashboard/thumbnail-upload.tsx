"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, messageForStatus, uploadMessages } from "@/src/modules/media";

/** Uploads a cover image and hands back its permanent link. */
export function ThumbnailUpload({
  onUploaded,
  label = "Upload cover image",
}: {
  onUploaded: (url: string) => void;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(file: File) {
    setError(null);
    // Obvious problems are reported instantly; the server still checks everything again.
    if (file.size === 0) return setError(`${file.name}: ${uploadMessages.empty}`);
    if (file.size > MAX_UPLOAD_BYTES) {
      return setError(`${file.name}: ${uploadMessages.tooLarge(file.size)}`);
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/dashboard/upload-thumbnail", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
      if (!res.ok || !data.url) {
        setError(`${file.name}: ${data.message ?? messageForStatus(res.status)}`);
        return;
      }
      onUploaded(data.url);
    } catch {
      setError(`${file.name}: ${uploadMessages.network}`);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-1">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={label}
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void send(f);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? "Uploading…" : label}
      </Button>
      <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to {MAX_UPLOAD_MB} MB.</p>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
