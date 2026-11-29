"use client";

import { useActionState } from "react";
import {
  cancelVerificationAction,
  requestVerificationAction,
  type FormState,
} from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "./form-message";

export function VerifyForm({
  pending,
  rejected,
}: {
  pending: { platform: string; profileUrl: string; code: string } | null;
  rejected: boolean;
}) {
  const [state, action, busy] = useActionState<FormState, FormData>(requestVerificationAction, {});
  if (pending) {
    return (
      <div className="space-y-3 text-sm">
        <p>
          Add this code to your bio on{" "}
          <a href={pending.profileUrl} target="_blank" rel="noreferrer" className="underline">
            {pending.profileUrl.replace("https://www.", "")}
          </a>
          , then leave it there until you see the Verified badge.
        </p>
        <p className="rounded-md bg-muted px-3 py-2 font-mono text-base select-all">
          {pending.code}
        </p>
        <p className="text-muted-foreground">
          We check requests by hand, usually within a few days.
        </p>
        <form action={cancelVerificationAction}>
          <Button type="submit" variant="outline" size="sm">
            Cancel request
          </Button>
        </form>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-2">
      <Label htmlFor="profileUrl">Link to your profile</Label>
      <div className="flex gap-2">
        <Input
          id="profileUrl"
          name="profileUrl"
          type="url"
          required
          placeholder="https://www.instagram.com/pallet.the.robot/"
        />
        <Button type="submit" disabled={busy}>
          Request
        </Button>
      </div>
      {rejected && (
        <p className="text-xs text-muted-foreground">
          Your last request was not approved. You can try again.
        </p>
      )}
      <FormMessage error={state.error} ok={state.ok} okText="Request sent." />
    </form>
  );
}
