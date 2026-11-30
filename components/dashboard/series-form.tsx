"use client";

import { useActionState, useState } from "react";
import {
  createSeriesAction,
  updateSeriesAction,
  type FormState,
} from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { suggestSlug } from "@/src/modules/series/slug";
import { FormMessage } from "./form-message";
import { ThumbnailUpload } from "./thumbnail-upload";

interface Props {
  series?: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    coverUrl: string | null;
    published: boolean;
  };
}

export function SeriesForm({ series }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    series ? updateSeriesAction : createSeriesAction,
    {},
  );
  const [title, setTitle] = useState(series?.title ?? "");
  const [slug, setSlug] = useState(series?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(series));
  const [coverUrl, setCoverUrl] = useState(series?.coverUrl ?? "");

  return (
    <form action={action} className="space-y-4">
      {series && <input type="hidden" name="id" value={series.id} />}
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          value={title}
          maxLength={120}
          required
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugEdited) setSlug(suggestSlug(e.target.value));
          }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slug">Slug</Label>
        <Input
          id="slug"
          name="slug"
          value={slug}
          disabled={series?.published}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugEdited(true);
          }}
        />
        <p className="text-xs text-muted-foreground">
          3–60 characters, lowercase, hyphens.{" "}
          {series?.published
            ? "Locked: the series has been published."
            : "Editable until you first publish."}
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <textarea
          id="description"
          name="description"
          defaultValue={series?.description ?? ""}
          maxLength={1000}
          rows={3}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="coverUrl">Series cover link (optional)</Label>
        <Input
          id="coverUrl"
          name="coverUrl"
          type="text"
          inputMode="url"
          placeholder="https://…"
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
        />
        <ThumbnailUpload label="Upload from device" onUploaded={setCoverUrl} />
        <p className="text-xs text-muted-foreground">
          Leave empty to use the first part&apos;s cover, or upload an image or paste an image link.
        </p>
      </div>
      <FormMessage error={state.error} ok={state.ok} />
      <Button type="submit" disabled={pending}>
        {series ? "Save details" : "Create draft"}
      </Button>
    </form>
  );
}
