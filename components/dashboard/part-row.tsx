"use client";

import { RetryImage } from "@/components/dashboard/retry-image";
import { useActionState, useState } from "react";
import {
  deletePartAction,
  movePartAction,
  updatePartAction,
  type FormState,
} from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "./confirm-submit";
import { Input } from "@/components/ui/input";
import { FormMessage } from "./form-message";
import { ThumbnailUpload } from "./thumbnail-upload";
import { cleanPartTitle, partLabel } from "@/src/modules/series/part-title";

export interface PartRowData {
  id: string;
  position: number;
  platform: string;
  url: string;
  title: string | null;
  thumbnailUrl: string | null;
  thumbnailSource: string;
}

const SOURCE_LABEL: Record<string, string> = {
  oembed: "fetched preview",
  og: "fetched preview",
  upload: "uploaded",
  url: "entered by hand",
  none: "no cover",
};

export function PartRow({
  part,
  seriesId,
  isFirst,
  isLast,
}: {
  part: PartRowData;
  seriesId: string;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePartAction, {});
  const [thumb, setThumb] = useState(part.thumbnailUrl ?? "");
  const [uploaded, setUploaded] = useState(false);
  const canUpload = part.platform === "instagram" || !thumb;
  return (
    <li className="space-y-3 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="mr-2 inline-block rounded bg-muted px-2 py-0.5 text-xs font-medium capitalize">
            {part.platform}
          </span>
          <span className="min-w-0 wrap-anywhere text-sm font-medium">
            {partLabel(part.position, part.title)}
          </span>
          <a
            href={part.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-xs text-muted-foreground underline"
          >
            {part.url}
          </a>
        </div>
        <div className="flex shrink-0 gap-1">
          <form action={movePartAction}>
            <input type="hidden" name="seriesId" value={seriesId} />
            <input type="hidden" name="partId" value={part.id} />
            <input type="hidden" name="direction" value="up" />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={isFirst}
              aria-label={`Move part ${part.position} up`}
            >
              ↑
            </Button>
          </form>
          <form action={movePartAction}>
            <input type="hidden" name="seriesId" value={seriesId} />
            <input type="hidden" name="partId" value={part.id} />
            <input type="hidden" name="direction" value="down" />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={isLast}
              aria-label={`Move part ${part.position} down`}
            >
              ↓
            </Button>
          </form>
        </div>
      </div>
      <form action={action} className="space-y-2">
        <input type="hidden" name="seriesId" value={seriesId} />
        <input type="hidden" name="partId" value={part.id} />
        <input type="hidden" name="thumbnailSource" value={uploaded ? "upload" : "url"} />
        <Input
          name="title"
          defaultValue={cleanPartTitle(part.title) ?? ""}
          maxLength={200}
          required
          aria-label="Part title"
        />
        <Input
          name="thumbnailUrl"
          type="text"
          inputMode="url"
          value={thumb}
          onChange={(e) => {
            setThumb(e.target.value);
            setUploaded(false);
          }}
          placeholder="Cover image link (optional)"
          aria-label="Cover image link"
        />
        {thumb && <RetryImage src={thumb} className="h-16 w-12 rounded object-cover" />}
        <p className="text-xs text-muted-foreground">
          Cover:{" "}
          {uploaded
            ? "uploaded (save to keep it)"
            : (SOURCE_LABEL[part.thumbnailSource] ?? "no cover")}
        </p>
        {!thumb && (
          <p className="text-xs text-amber-700">
            No cover yet. Parts with a cover stand out on your series page and in link previews.
          </p>
        )}
        {canUpload && (
          <ThumbnailUpload
            label={thumb ? "Replace cover image" : "Upload cover image"}
            onUploaded={(u) => {
              setThumb(u);
              setUploaded(true);
            }}
          />
        )}
        <FormMessage error={state.error} ok={state.ok} />
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={pending}>
            Save
          </Button>
        </div>
      </form>
      <form action={deletePartAction}>
        <input type="hidden" name="seriesId" value={seriesId} />
        <input type="hidden" name="partId" value={part.id} />
        <ConfirmSubmit
          variant="outline"
          size="sm"
          className="w-full border-red-300 text-red-700 hover:bg-red-50 sm:w-auto"
          message={`Delete part ${part.position}${cleanPartTitle(part.title) ? ` (“${cleanPartTitle(part.title)}”)` : ""}? This can't be undone.`}
        >
          Delete part
        </ConfirmSubmit>
      </form>
    </li>
  );
}
