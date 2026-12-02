import type { Metadata } from "next";
import Link from "next/link";
import { VerifyForm } from "@/components/dashboard/verify-form";
import { VerifiedBadge } from "@/components/verified-badge";
import { getVerificationState } from "@/src/server/verification-repository";
import { HandleForm } from "@/components/dashboard/handle-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSessionUserId } from "@/src/server/session";
import { isSuspended } from "@/src/server/moderation-repository";
import { getUserHandle, listOwnedSeriesWithCounts } from "@/src/server/series-repository";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string }>;
}) {
  const { handle: handleNotice } = await searchParams;
  const userId = await requireSessionUserId();
  const [handle, list, suspended, verify] = await Promise.all([
    getUserHandle(userId),
    listOwnedSeriesWithCounts(userId),
    isSuspended(userId),
    getVerificationState(userId),
  ]);

  return (
    <main className="space-y-8">
      {handleNotice === "claimed" && handle && (
        <p
          role="status"
          className="rounded-md border border-green-300 bg-green-50 p-3 text-sm text-green-900"
        >
          Handle saved. Your public links will start with @{handle}.
        </p>
      )}
      {suspended && (
        <p
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900"
        >
          Your account was suspended after a report, so your series are hidden. Adult or sexual
          content is not allowed. Contact us through the link in the footer if you think this is a
          mistake.
        </p>
      )}
      {!handle && (
        <Card>
          <CardHeader>
            <CardTitle>Choose your handle</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Your handle appears in your public links. You can start drafts now, but you need one
              to publish.
            </p>
            <HandleForm current={null} />
          </CardContent>
        </Card>
      )}

      {handle && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Verification {verify.verifiedAt && <VerifiedBadge />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {verify.verifiedAt ? (
              <p className="text-sm text-muted-foreground">
                Viewers see a Verified badge next to @{handle}.
              </p>
            ) : (
              <>
                <p className="mb-4 text-sm text-muted-foreground">
                  Show viewers the account is really yours. Paste your profile link, add a short
                  code to your bio, and we confirm it.
                </p>
                <VerifyForm pending={verify.pending} rejected={verify.lastRejected} />
              </>
            )}
          </CardContent>
        </Card>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Your series</h1>
          <Button asChild>
            <Link href="/dashboard/series/new">New series</Link>
          </Button>
        </div>
        {list.length === 0 ? (
          <p className="text-muted-foreground">
            No series yet. Create a draft and paste your part links.
          </p>
        ) : (
          <ul className="space-y-2">
            {list.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/dashboard/series/${s.id}`}
                  className="block rounded-lg border border-border p-4 hover:bg-muted"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 wrap-anywhere font-medium">{s.title}</span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs ${s.isPublished ? "bg-green-100 text-green-800" : "bg-muted"}`}
                    >
                      {s.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {s.partCount} {s.partCount === 1 ? "part" : "parts"} · updated{" "}
                    {s.updatedAt.toLocaleDateString("en", { dateStyle: "medium" })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {handle && (
        <section>
          <HandleForm current={handle} />
        </section>
      )}
    </main>
  );
}
