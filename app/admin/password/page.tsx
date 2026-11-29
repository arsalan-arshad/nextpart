import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeAdminPassword, MIN_ADMIN_PASSWORD, requireAdmin } from "@/src/server/admin-auth";
import { clientKey } from "@/src/server/client-ip";
import { rateLimit } from "@/src/server/rate-limit";
import { AdminNav } from "../admin-nav";

export const dynamic = "force-dynamic";

async function change(formData: FormData) {
  "use server";
  await requireAdmin();
  if (!rateLimit(`admin-pw:${await clientKey()}`, 5, 15 * 60_000)) {
    redirect("/admin/password?e=limited");
  }
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next !== String(formData.get("confirm") ?? "")) redirect("/admin/password?e=mismatch");
  const result = await changeAdminPassword(current, next);
  redirect(result === "ok" ? "/admin/password?ok=1" : `/admin/password?e=${result}`);
}

const ERRORS: Record<string, string> = {
  limited: "Too many attempts. Try again in 15 minutes.",
  mismatch: "The two new passwords are not the same.",
  wrong_current: "The current password is wrong.",
  too_short: `Use at least ${MIN_ADMIN_PASSWORD} characters.`,
  same: "Choose a password different from the current one.",
};

export default async function PasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; ok?: string }>;
}) {
  await requireAdmin();
  const { e, ok } = await searchParams;
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Change password</h1>
      <AdminNav current="password" />
      <form action={change} className="max-w-sm space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current">Current password</Label>
          <Input
            id="current"
            name="current"
            type="password"
            required
            autoComplete="current-password"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="next">New password</Label>
          <Input
            id="next"
            name="next"
            type="password"
            required
            minLength={MIN_ADMIN_PASSWORD}
            autoComplete="new-password"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Repeat new password</Label>
          <Input id="confirm" name="confirm" type="password" required autoComplete="new-password" />
        </div>
        {e && ERRORS[e] && (
          <p role="alert" className="text-sm text-red-600">
            {ERRORS[e]}
          </p>
        )}
        {ok && (
          <p className="text-sm text-green-700">Password changed. Other sessions are signed out.</p>
        )}
        <Button type="submit">Change password</Button>
      </form>
      <p className="max-w-prose text-sm text-muted-foreground">
        The new password is saved in the database and is used instead of{" "}
        <code>ADMIN_PASSWORD_HASH</code>. If you forget it, run <code>pnpm admin:hash</code> and put
        a new hash in Railway: a changed hash there takes over again.
      </p>
    </main>
  );
}
