import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/src/server/admin-auth";
import { listAccounts } from "@/src/server/admin-accounts-repository";
import { AdminNav } from "../admin-nav";

export const dynamic = "force-dynamic";

const FILTERS = [
  { v: "all", label: "All" },
  { v: "suspended", label: "Suspended" },
  { v: "verified", label: "Verified" },
] as const;

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; filter?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = sp.filter === "suspended" || sp.filter === "verified" ? sp.filter : "all";
  const { rows, total, page, pages } = await listAccounts({
    q: sp.q,
    page: Number(sp.page) || 1,
    filter,
  });
  const href = (over: Record<string, string | number>) => {
    const p = new URLSearchParams();
    if (sp.q) p.set("q", sp.q);
    if (filter !== "all") p.set("filter", filter);
    for (const [k, v] of Object.entries(over)) p.set(k, String(v));
    return `/admin/accounts?${p}`;
  };

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Accounts ({total})</h1>
      <AdminNav current="accounts" />
      <form className="flex gap-2" role="search">
        <Input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search email, handle or name"
          aria-label="Search accounts"
        />
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <Button type="submit">Search</Button>
      </form>
      <div className="flex gap-4 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f.v}
            href={href({ filter: f.v, page: 1 })}
            className={filter === f.v ? "font-semibold" : "underline"}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">No accounts match.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {rows.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/accounts/${a.id}`} className="block space-y-1 p-4 hover:bg-muted">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{a.handle ? `@${a.handle}` : "(no handle)"}</span>
                  <span className="text-sm text-muted-foreground">{a.email}</span>
                  {a.verifiedAt && (
                    <span className="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">
                      Verified
                    </span>
                  )}
                  {a.suspendedAt && (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">
                      Suspended
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Joined {a.createdAt.toISOString().slice(0, 10)} · {a.seriesPublished}/
                  {a.seriesTotal} series published · {a.followers} followers · {a.reportsAgainst}{" "}
                  report{a.reportsAgainst === 1 ? "" : "s"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href({ page: page - 1 })}>Previous</Link> : <span />}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={href({ page: page + 1 })}>Next</Link> : <span />}
        </div>
      )}
    </main>
  );
}
