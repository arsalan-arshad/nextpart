"use client";

import { Button } from "@/components/ui/button";

/** A submit button that asks "are you sure?" first. Use it for deletes. */
export function ConfirmSubmit({
  message,
  children,
  ...props
}: { message: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
