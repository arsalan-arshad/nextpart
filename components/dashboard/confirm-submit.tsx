"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** A submit button that asks "are you sure?" first, and locks while the request runs. Use it for deletes. */
export function ConfirmSubmit({
  message,
  children,
  ...props
}: { message: string } & React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      {...props}
      disabled={pending || props.disabled}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "Deleting…" : children}
    </Button>
  );
}
