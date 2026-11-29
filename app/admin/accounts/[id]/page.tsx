import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/src/modules/moderation";
import { requireAdmin } from "@/src/server/admin-auth";
import { getAccountDetail } from "@/src/server/admin-accounts-repository";
import { moderate } from "../../actions";
import { AdminNav } from "../../admin-nav";
import { countryName } from "@/components/analytics/breakdown-table";
import { formatPlace } from "@/src/modules/analytics";

export const dynamic = "force-dynamic";

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "—");

function Act({
  label,
  action,
  ids,
  variant = "outline",
}: {
  label: string;
  action: string;
  ids: Record<string, string>;
  variant?: "outline" | "destructive" | "default";
}) {
  return (
    <form action={moderate}>
      <input type="hidden" name="action" value={action} />
      {Object.entries(ids).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Button type="submit" size="sm" variant={variant}>
        {label}
      </Button>
    </form>
  );
}

export default async function AccountPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const data = await getAccountDetail(id.data);
  if (!data) notFound();
  const { user, series, reports, logins } = data;
  const reason = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">{user.handle ? `@${user.handle}` : user.email}</h1>
      <AdminNav current="accounts" />
      <Link href="/admin/accounts" className="text-sm underline">
        All accounts
      </Link>

      <section className="space-y-3 rounded-lg border border-border p-4">
        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="break-all">{user.email}</dd>
          <dt className="text-muted-foreground">Name</dt>
          <dd>{user.name ?? "—"}</dd>
          <dt className="text-muted-foreground">Handle</dt>
          <dd>
            {user.handle ? (
              <a href={`/@${user.handle}`} target="_blank" rel="noreferrer" className="underline">
                @{user.handle}
              </a>
            ) : (
              "—"
            )}
          </dd>
          <dt className="text-muted-foreground">Bio</dt>
          <dd className="whitespace-pre-line">{user.bio ?? "—"}</dd>
          <dt className="text-muted-foreground">Joined</dt>
          <dd>{day(user.createdAt)}</dd>
          <dt className="text-muted-foreground">Email confirmed</dt>
          <dd>{day(user.emailVerified)}</dd>
          <dt className="text-muted-foreground">Verified</dt>
          <dd>{day(user.verifiedAt)}</dd>
          <dt className="text-muted-foreground">Suspended</dt>
          <dd>{day(user.suspendedAt)}</dd>
          <dt className="text-muted-foreground">Account id</dt>
          <dd className="break-all font-mono text-xs">{user.id}</dd>
        </dl>
        <div className="flex flex-wrap gap-2 pt-2">
          {user.suspendedAt ? (
            <Act label="Restore account" action="restore_user" ids={{ userId: user.id }} />
          ) : (
            <Act
              label="Suspend account"
              variant="destructive"
              action="suspend_user"
              ids={{ userId: user.id }}
            />
          )}
          {user.verifiedAt ? (
            <Act label="Remove verified badge" action="unverify_user" ids={{ userId: user.id }} />
          ) : (
            user.handle && (
              <Act label="Mark as verified" action="verify_user" ids={{ userId: user.id }} />
            )
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Suspending hides every series of this account, stops it publishing and stops follower
          emails. Restoring brings them back.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Series ({series.length})</h2>
        {series.length === 0 ? (
          <p className="text-sm text-muted-foreground">No series.</p>
        ) : (
          <ul className="space-y-2">
            {series.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {s.isPublished && user.handle ? (
                      <a
                        href={`/@${user.handle}/${s.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline"
                      >
                        {s.title}
                      </a>
                    ) : (
                      s.title
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.isPublished ? "Published" : "Draft"}
                    {s.hiddenAt && " · hidden by admin"} · {s.partCount} part
                    {s.partCount === 1 ? "" : "s"} · {s.followers} follower
                    {s.followers === 1 ? "" : "s"}
                  </p>
                </div>
                {s.hiddenAt ? (
                  <Act label="Restore" action="restore_series" ids={{ seriesId: s.id }} />
                ) : (
                  <Act
                    label="Hide"
                    variant="destructive"
                    action="hide_series"
                    ids={{ seriesId: s.id }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recent sign-ins ({logins.length})</h2>
        {logins.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            None recorded yet. Sign-ins are logged from now on.
          </p>
        ) : (
          <ul className="space-y-1 text-sm">
            {logins.map((l) => (
              <li key={l.at.toISOString()}>
                {day(l.at)} ·{" "}
                {l.country
                  ? l.city
                    ? `${l.city}, ${countryName(l.country)}`
                    : countryName(l.country)
                  : formatPlace(null, null)}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Approximate place of each sign-in. Only admins see this; no IP address is stored.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Reports about this account ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">None.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {reports.map((r) => (
              <li key={r.id}>
                {day(r.createdAt)} · {reason(r.reason)} · {r.status}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
