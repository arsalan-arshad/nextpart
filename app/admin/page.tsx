import Link from "next/link";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/src/modules/moderation";
import { requireAdmin } from "@/src/server/admin-auth";
import { listReports } from "@/src/server/moderation-repository";
import { logout, moderate } from "./actions";

const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

function Act({
  label,
  action,
  ids,
  variant = "outline",
}: {
  label: string;
  action: string;
  ids: Record<string, string | null | undefined>;
  variant?: "outline" | "destructive" | "default";
}) {
  return (
    <form action={moderate}>
      <input type="hidden" name="action" value={action} />
      {Object.entries(ids).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v ?? ""} />
      ))}
      <Button type="submit" size="sm" variant={variant}>
        {label}
      </Button>
    </form>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  await requireAdmin();
  const { view } = await searchParams;
  const closed = view === "closed";
  const rows = await listReports(closed ? "closed" : "open");

  return (
    <main className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Reports</h1>
        <form action={logout}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </header>
      <nav className="flex gap-4 text-sm">
        <Link href="/admin" className={closed ? "underline" : "font-semibold"}>
          Open
        </Link>
        <Link href="/admin?view=closed" className={closed ? "font-semibold" : "underline"}>
          Handled
        </Link>
        <Link href="/admin/verifications" className="underline">
          Verification
        </Link>
      </nav>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">
          {closed ? "Nothing handled yet." : "No open reports."}
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="space-y-3 rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">{reasonLabel(r.reason)}</p>
                <p className="text-xs text-muted-foreground">
                  {r.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC ·{" "}
                  {r.sameTargetReports} report{r.sameTargetReports === 1 ? "" : "s"} on this target
                </p>
              </div>
              <p className="text-sm">
                {r.targetType === "series" ? "Series" : "Profile"}:{" "}
                {r.seriesPath ? (
                  <a href={r.seriesPath} target="_blank" rel="noreferrer" className="underline">
                    {r.seriesTitle}
                  </a>
                ) : (
                  <a href={`/@${r.handle}`} target="_blank" rel="noreferrer" className="underline">
                    @{r.handle}
                  </a>
                )}
                {r.handle && r.seriesPath ? ` by @${r.handle}` : ""}
                {r.seriesHidden && " · hidden"}
                {r.suspended && " · account suspended"}
              </p>
              {r.note && (
                <p className="whitespace-pre-line text-sm text-muted-foreground">{r.note}</p>
              )}
              {r.contact && <p className="text-xs text-muted-foreground">Contact: {r.contact}</p>}
              <div className="flex flex-wrap gap-2">
                {!closed && <Act label="Dismiss" action="dismiss" ids={{ reportId: r.id }} />}
                {r.seriesId &&
                  (r.seriesHidden ? (
                    <Act
                      label="Restore series"
                      action="restore_series"
                      ids={{ seriesId: r.seriesId, reportId: closed ? null : r.id }}
                    />
                  ) : (
                    <Act
                      label="Hide series"
                      variant="destructive"
                      action="hide_series"
                      ids={{ seriesId: r.seriesId, reportId: closed ? null : r.id }}
                    />
                  ))}
                {r.userId &&
                  (r.suspended ? (
                    <Act
                      label="Restore account"
                      action="restore_user"
                      ids={{ userId: r.userId, reportId: closed ? null : r.id }}
                    />
                  ) : (
                    <Act
                      label="Suspend account"
                      variant="destructive"
                      action="suspend_user"
                      ids={{ userId: r.userId, reportId: closed ? null : r.id }}
                    />
                  ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
