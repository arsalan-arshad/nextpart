"use client";

import { useActionState } from "react";
import { setHandleAction, type FormState } from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "./form-message";

export function HandleForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setHandleAction, {});
  return (
    <form action={action} className="space-y-2">
      {current === null && <input type="hidden" name="first" value="1" />}
      <Label htmlFor="handle">Your handle</Label>
      <div className="flex gap-2">
        <div className="flex flex-1 items-center gap-1">
          <span className="text-muted-foreground">@</span>
          <Input
            id="handle"
            name="handle"
            defaultValue={current ?? ""}
            placeholder="pallet.the.robot"
            required
            autoCapitalize="none"
            autoCorrect="off"
          />
        </div>
        <Button type="submit" disabled={pending}>
          {current ? "Change" : "Claim"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        3–30 characters: lowercase letters, numbers, dot and underscore. No hyphens or spaces.
        {current ? " Changing it breaks old links; they aren't redirected." : ""}
      </p>
      {/* hide the previous result while a new attempt is running */}
      {!pending && <FormMessage error={state.error} ok={state.ok} okText="Handle saved." />}
    </form>
  );
}
