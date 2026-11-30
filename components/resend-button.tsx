"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { formatCountdown } from "@/src/lib/resend-cooldown";

function Inner({ left }: { left: number }) {
  const { pending } = useFormStatus();
  const waiting = left > 0;
  return (
    <Button type="submit" variant="outline" disabled={waiting || pending} aria-disabled={waiting || pending}>
      {pending ? "Sending…" : waiting ? `Resend in ${formatCountdown(left)}` : "Resend the link"}
    </Button>
  );
}

/**
 * Resend button that stays disabled, with a visible countdown, until the cooldown is over.
 * The page passes key={remaining} so a fresh page load restarts the timer.
 */
export function ResendButton({ remaining }: { remaining: number }) {
  const [end] = useState(() => Date.now() + remaining * 1000);
  const [left, setLeft] = useState(remaining);
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [end, remaining]);
  return <Inner left={left} />;
}
