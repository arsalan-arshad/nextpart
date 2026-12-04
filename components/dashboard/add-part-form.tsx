"use client";

import { RetryImage } from "@/components/dashboard/retry-image";
import { useActionState, useState } from "react";
import { addPartAction, type FormState } from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "./form-message";
import { ThumbnailUpload } from "./thumbnail-upload";

type Preview =
  { kind: "idle" } | { kind: "loading" } | { kind: "fetched" } | { kind: "manual"; reason: string };

export function AddPartForm({ seriesId, partCount }: { seriesId: string; partCount: number }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [thumb, setThumb] = useState("");
  const [fetchedThumb, setFetchedThumb] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [preview, setPreview] = useState<Preview>({ kind: "idle" });
  // "Part added." should disappear as soon as the person starts the next one.
  const [dirty, setDirty] = useState(false);
  // "" = at the end; otherwise the 1-based slot to insert at.
  const [position, setPosition] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addPartAction(prev, formData);
    setDirty(false);
    if (result.ok) {
      setUrl("");
      setTitle("");
      setThumb("");
      setFetchedThumb(false);
      setUploaded(false);
      setPosition("");
      setPreview({ kind: "idle" });
    }
    return result;
  }, {});

  const isInstagram = /^https?:\/\/(www\.|m\.)?instagram\.com\//i.test(url.trim());
  // YouTube titles are fetched when the part is added, so only other platforms need one typed.
  const isYouTube = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url.trim());
  const canUpload = isInstagram || preview.kind === "manual";

  async function fetchPreview() {
    setPreview({ kind: "loading" });
    try {
      const res = await fetch("/api/dashboard/oembed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as {
        message?: string;
        preview?:
          | { status: "fetched"; title: string | null; thumbnailUrl: string | null }
          | { status: "unavailable"; reason?: string };
      };
      if (!res.ok || !data.preview) {
        setPreview({ kind: "manual", reason: data.message ?? "Preview failed." });
        return;
      }
      if (data.preview.status === "fetched") {
        if (data.preview.title) setTitle(data.preview.title);
        if (data.preview.thumbnailUrl) {
          setThumb(data.preview.thumbnailUrl);
          setFetchedThumb(true);
        }
        setPreview({ kind: "fetched" });
      } else {
        const why = data.preview.reason;
        const isTikTok = /(^|\.)tiktok\.com\//i.test(url.replace(/^https?:\/\//, ""));
        setPreview({
          kind: "manual",
          reason: isTikTok
            ? "TikTok no longer shares a title or cover image. Type the title below and upload a cover."
            : why === "timeout"
              ? "The platform took too long to answer."
              : why === "failed"
                ? "The platform didn't return a preview for this link (it may be private, removed, or blocking automated requests)."
                : "No preview is available for this link.",
        });
      }
    } catch {
      setPreview({ kind: "manual", reason: "Preview failed." });
    }
  }

  return (
    <form action={action} className="space-y-3 rounded-lg border border-border p-4">
      <input type="hidden" name="seriesId" value={seriesId} />
      <input
        type="hidden"
        name="thumbnailSource"
        value={uploaded ? "upload" : fetchedThumb ? "oembed" : "none"}
      />
      <h3 className="font-medium">Add a part</h3>
      <div className="space-y-2">
        <Label htmlFor="part-url">Video link (Instagram, TikTok or YouTube)</Label>
        <div className="flex gap-2">
          <Input
            id="part-url"
            name="url"
            type="text"
            inputMode="url"
            required
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setDirty(true);
            }}
            placeholder="https://…"
          />
          <Button
            type="button"
            variant="outline"
            disabled={!url || isInstagram || preview.kind === "loading"}
            onClick={fetchPreview}
          >
            {preview.kind === "loading" ? "Fetching…" : "Preview"}
          </Button>
        </div>
        {preview.kind === "fetched" && (
          <p className="text-sm text-green-700">
            {title
              ? "Preview fetched. You can still edit the title and cover."
              : "Cover fetched, but the platform gave no title. Type the title below."}
          </p>
        )}
        {isInstagram && (
          <p className="text-sm text-muted-foreground">
            Instagram doesn&apos;t share a title or image. Type the title and upload a cover below.
          </p>
        )}
        {preview.kind === "manual" && !isInstagram && (
          <p className="text-sm text-amber-700">
            {preview.reason} Enter the title by hand below; the cover is optional.
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="part-title">Title</Label>
        <Input
          id="part-title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          required={!isYouTube}
          placeholder={isYouTube ? "Leave empty to use the YouTube title" : undefined}
        />
        <p className="text-xs text-muted-foreground">
          Parts are numbered for you, so leave out &quot;Part 1&quot;.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="part-thumb">Cover image link (optional)</Label>
        <Input
          id="part-thumb"
          name="thumbnailUrl"
          type="url"
          inputMode="url"
          value={thumb}
          onChange={(e) => {
            setThumb(e.target.value);
            setFetchedThumb(false);
            setUploaded(false);
          }}
          placeholder="https://…"
        />
        {thumb && (
          <div className="flex items-center gap-3">
            <RetryImage src={thumb} className="h-16 w-12 rounded object-cover" />
            <p className="text-xs text-muted-foreground">
              {uploaded
                ? "Source: uploaded"
                : fetchedThumb
                  ? "Source: fetched preview"
                  : "Source: entered by hand"}
            </p>
          </div>
        )}
        {canUpload && (
          <ThumbnailUpload
            onUploaded={(u) => {
              setThumb(u);
              setUploaded(true);
              setFetchedThumb(false);
            }}
          />
        )}
      </div>
      {partCount > 0 && (
        <div className="space-y-2">
          <Label htmlFor="part-position">Where does it go?</Label>
          <select
            id="part-position"
            name="position"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="">At the end (part {partCount + 1})</option>
            {Array.from({ length: partCount }, (_, i) => (
              <option key={i + 1} value={String(i + 1)}>
                Insert as part {i + 1} (later parts move down)
              </option>
            ))}
          </select>
        </div>
      )}
      <FormMessage
        error={dirty ? undefined : state.error}
        ok={dirty ? undefined : state.ok}
        okText="Part added."
      />
      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          Adding the part. This can take a few seconds while we fetch the preview.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? "Adding…" : "Add part"}
        </Button>
        {state.duplicate && !dirty && (
          <Button
            type="submit"
            name="allowDuplicate"
            value="1"
            variant="outline"
            disabled={pending}
          >
            Add anyway
          </Button>
        )}
      </div>
    </form>
  );
}
