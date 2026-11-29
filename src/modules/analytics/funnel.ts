export interface PartClickStats {
  partId: string;
  position: number;
  title: string | null;
  /** Every click, including repeats by the same visitor. */
  totalClicks: number;
  /** Distinct visitors who clicked this part. */
  uniqueClicks: number;
}

export interface FunnelStep extends PartClickStats {
  /**
   * Drop-off from the previous part to this one:
   * `1 - uniqueClicks(N+1) / uniqueClicks(N)`. Null for the first part, and when
   * nobody clicked the previous part (the ratio is undefined, never 0 or NaN).
   * Can be negative when a part gets more unique clickers than the one before it
   * (for example visitors who arrived via a deep link); it is not clamped.
   */
  dropOff: number | null;
}

/** Ratio helper: null instead of NaN/Infinity when the denominator is not positive. */
export function safeRatio(numerator: number, denominator: number): number | null {
  if (!(denominator > 0)) return null;
  return numerator / denominator;
}

/** Drop-off from a step with `previousUnique` clickers to one with `currentUnique`. */
export function dropOff(previousUnique: number, currentUnique: number): number | null {
  const ratio = safeRatio(currentUnique, previousUnique);
  return ratio === null ? null : 1 - ratio;
}

/** Order by part position and compute the drop-off between each pair of neighbours. */
export function buildFunnel(parts: readonly PartClickStats[]): FunnelStep[] {
  const sorted = [...parts].sort((a, b) => a.position - b.position);
  return sorted.map((part, i) => {
    const previous = sorted[i - 1];
    return {
      ...part,
      dropOff: previous ? dropOff(previous.uniqueClicks, part.uniqueClicks) : null,
    };
  });
}

/** Share of page-view visitors who clicked anything, or null with no views. */
export function clickThroughRate(uniquePageViews: number, uniqueClickers: number): number | null {
  return safeRatio(uniqueClickers, uniquePageViews);
}

/** "42%" for a ratio, rounded; null renders as an em dash. */
export function formatPercent(ratio: number | null): string {
  if (ratio === null || !Number.isFinite(ratio)) return "–";
  return `${Math.round(ratio * 100)}%`;
}
