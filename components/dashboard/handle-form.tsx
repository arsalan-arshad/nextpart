"use client";

import { useActionState, useState } from "react";
import { setHandleAction, type FormState } from "@/app/(dashboard)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateHandle } from "@/src/modules/series/handle";
import { FormMessage } from "./form-message";

export function HandleForm({ current }: { current: string | null }) {
  const [value, setValue] = useState(current ?? "");
  // The last server answer is hidden as soon as the person edits the field again.
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    setDirty(false);
    return setHandleAction(prev, formData);
  }, {});
  const check = value.trim() && value.trim() !== current ? validateHandle(value) : null;
  // Don't repeat the rule: once the server has answered with the same text, that message is enough.
  const serverShowing = !pending && !dirty && Boolean(state.error);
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
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setDirty(true);
            }}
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
      {check && !check.ok && !serverShowing && <p className="text-sm text-amber-700">{check.error.message}</p>}
      {/* hide the previous result while a new attempt is running or the field was edited */}
      {!pending && !dirty && <FormMessage error={state.error} ok={state.ok} okText="Handle saved." />}
    </form>
  );
}
