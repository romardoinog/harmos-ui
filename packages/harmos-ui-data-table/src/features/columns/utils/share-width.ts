/** A column that takes a part of the free space. All widths are in pixels. */
export interface FlexItem {
  field: string;
  flex: number;
  min: number;
  max: number;
}

/** Keeps a width inside its limits. The upper limit wins if the two do not fit together. */
export function clampWidth(width: number, min: number, max: number): number {
  return Math.min(Math.max(width, min), max);
}

/**
 * Shares a space between columns by their `flex`. A column at its limit keeps that width, and the
 * others share the rest again, as in a CSS flex box.
 *
 * @example
 * // 300 pixels for `a` with flex 1 and `b` with flex 0.5 → a: 200, b: 100
 */
export default function shareWidth(
  items: ReadonlyArray<FlexItem>,
  space: number,
): ReadonlyMap<string, number> {
  const widths = new Map<string, number>();
  let open = items;
  let rest = space;
  while (open.length > 0) {
    let totalFlex = 0;
    for (const item of open) totalFlex += item.flex;
    const unit = Math.max(rest, 0) / totalFlex;

    // Above 0, the lower limits take more than there is. Below 0, the upper limits leave some.
    let excess = 0;
    for (const { flex, min, max } of open) {
      excess += clampWidth(flex * unit, min, max) - flex * unit;
    }
    const next: Array<FlexItem> = [];
    for (const item of open) {
      const share = item.flex * unit;
      const width = clampWidth(share, item.min, item.max);
      const isAtLimit = excess > 0 ? width > share : width < share;
      // NaN is not above 0, so the loop also ends if a flex or a limit is not a finite number.
      if (Math.abs(excess) > 0 && !isAtLimit) {
        next.push(item);
        continue;
      }
      widths.set(item.field, width);
      rest -= width;
    }
    open = next;
  }
  return widths;
}
