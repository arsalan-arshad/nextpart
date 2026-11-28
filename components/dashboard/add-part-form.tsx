"use client";

import { useActionState, useState } from "react";
import { addPartAction, type FormState } from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "./form-message";

type Preview =
  { kind: "idle" } | { kind: "loading" } | { kind: "fetched" } | { kind: "manual"; reason: string };

export function AddPartForm({ seriesId }: { seriesId: string }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [thumb, setThumb] = useState("");
  const [fetchedThumb, setFetchedThumb] = useState(false);
  const [preview, setPreview] = useState<Preview>({ kind: "idle" });
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addPartAction(prev, formData);
    if (result.ok) {
      setUrl("");
      setTitle("");
      setThumb("");
      setFetchedThumb(false);
      setPreview({ kind: "idle" });
    }
    return result;
  }, {});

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
          | { status: "unavailable" };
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
        setPreview({ kind: "manual", reason: "No preview available for this link." });
      }
    } catch {
      setPreview({ kind: "manual", reason: "Preview failed." });
    }
  }

  return (
    <form action={action} className="space-y-3 rounded-lg border border-border p-4">
      <input type="hidden" name="seriesId" value={seriesId} />
      <input type="hidden" name="thumbnailSource" value={fetchedThumb ? "oembed" : "none"} />
      <h3 className="font-medium">Add a part</h3>
      <div className="space-y-2">
        <Label htmlFor="part-url">Video link (Instagram, TikTok or YouTube)</Label>
        <div className="flex gap-2">
          <Input
            id="part-url"
            name="url"
            type="url"
            inputMode="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
          />
          <Button
            type="button"
            variant="outline"
            disabled={!url || preview.kind === "loading"}
            onClick={fetchPreview}
          >
            {preview.kind === "loading" ? "Fetching…" : "Preview"}
          </Button>
        </div>
        {preview.kind === "fetched" && (
          <p className="text-sm text-green-700">
            Preview fetched. You can still edit the title and cover.
          </p>
        )}
        {preview.kind === "manual" && (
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
          required
        />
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
          }}
          placeholder="https://…"
        />
        {thumb && (
          <p className="text-xs text-muted-foreground">
            {fetchedThumb ? "Source: fetched preview" : "Source: entered by hand"}
          </p>
        )}
      </div>
      <FormMessage error={state.error} ok={state.ok} okText="Part added." />
      <Button type="submit" disabled={pending}>
        Add part
      </Button>
    </form>
  );
}
