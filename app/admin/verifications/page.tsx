import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/src/server/admin-auth";
import { listPendingVerifications } from "@/src/server/verification-repository";
import { decideVerification } from "../actions";

export const dynamic = "force-dynamic";

export default async function VerificationsPage() {
  await requireAdmin();
  const rows = await listPendingVerifications();
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Verification requests</h1>
      <nav className="flex gap-4 text-sm">
        <Link href="/admin" className="underline">
          Reports
        </Link>
        <Link href="/admin/verifications" className="font-semibold">
          Verification
        </Link>
      </nav>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">No pending requests.</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="space-y-3 rounded-lg border border-border p-4">
              <p className="text-sm">
                {r.handle ? `@${r.handle}` : "(no handle)"} · {r.email}
              </p>
              <p className="text-sm">
                Open{" "}
                <a
                  href={r.profileUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="underline"
                >
                  {r.profileUrl}
                </a>{" "}
                and look for <span className="font-mono">{r.code}</span> in the bio.
              </p>
              <div className="flex gap-2">
                {(["approve", "reject"] as const).map((d) => (
                  <form key={d} action={decideVerification}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="decision" value={d} />
                    <Button
                      type="submit"
                      size="sm"
                      variant={d === "approve" ? "default" : "outline"}
                    >
                      {d === "approve" ? "Approve" : "Reject"}
                    </Button>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
