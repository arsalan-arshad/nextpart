import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Plain HTML form (works without JavaScript). Same reply for new and existing emails. */
export function FollowForm({
  handle,
  slug,
  state,
}: {
  handle: string;
  slug: string;
  state?: string;
}) {
  return (
    <section id="follow" className="mt-10 rounded-lg border border-border p-4">
      <h2 className="font-medium">Follow this series</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Get one email when a new part is added. No account, no other mail.
      </p>
      {state === "sent" ? (
        <p role="status" className="mt-3 text-sm">
          Thanks. If that address is valid, we&apos;ve sent a confirmation link. Nothing happens
          until you click it.
        </p>
      ) : (
        <form
          action={`/api/series/${encodeURIComponent(handle)}/${encodeURIComponent(slug)}/follow`}
          method="post"
          className="mt-3 space-y-2"
        >
          <Label htmlFor="follow-email">Email</Label>
          <div className="flex gap-2">
            <Input
              id="follow-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
            <Button type="submit">Follow</Button>
          </div>
          {/* Honeypot: real people never see or fill this. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="hidden"
          />
          {state === "invalid" && (
            <p role="alert" className="text-sm text-red-600">
              Enter a valid email address.
            </p>
          )}
          {state === "limited" && (
            <p role="alert" className="text-sm text-red-600">
              Too many attempts. Try again later.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            We use your email only for this series and never share it. Every email has an
            unsubscribe link.
          </p>
        </form>
      )}
    </section>
  );
}
