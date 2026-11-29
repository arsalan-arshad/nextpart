import { formatPlace, SOURCE_LABELS } from "@/src/modules/analytics";
import type { BreakdownRow } from "@/src/server/analytics-repository";

const regions =
  typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

export function countryName(code: string | null): string {
  if (!code) return "Unknown";
  try {
    return regions?.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Small "who and where" table: label, unique visitors, share of the total. */
export function BreakdownTable({
  title,
  rows,
  kind,
  empty = "No data yet.",
}: {
  title: string;
  rows: BreakdownRow[];
  kind: "source" | "country" | "city";
  empty?: string;
}) {
  const total = rows.reduce((n, r) => n + r.visitors, 0);
  const name = (r: BreakdownRow) =>
    kind === "source"
      ? (SOURCE_LABELS[(r.label ?? "direct") as keyof typeof SOURCE_LABELS] ?? r.label ?? "Direct")
      : kind === "country"
        ? countryName(r.label)
        : r.label
          ? formatPlace(r.detail ?? null, r.label)
          : "Unknown";
  return (
    <section className="space-y-2" data-testid={`breakdown-${kind}`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th className="py-2 pr-4 font-medium">{kind === "source" ? "Source" : "Place"}</th>
              <th className="py-2 pr-4 font-medium">Unique visitors</th>
              <th className="py-2 font-medium">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.label}-${r.detail}-${i}`} className="border-b border-border">
                <td className="py-2 pr-4">{name(r)}</td>
                <td className="py-2 pr-4">{r.visitors}</td>
                <td className="py-2">{total ? `${Math.round((r.visitors / total) * 100)}%` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
