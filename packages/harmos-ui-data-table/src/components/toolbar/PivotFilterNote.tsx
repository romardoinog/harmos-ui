import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import useLabels from "../shell/use-labels";
import { hasCompactRow } from "./DefaultToolbar";
import selectIgnoredRuleCount from "./select-ignored-rule-count";

/** Whether `ToolbarSummary` shows, which then says the same. */
function hasSummary(table: Table): boolean {
  const { showToolbar, slots } = table.store.getProps();
  if (showToolbar !== true || slots?.toolbar != null) return false;
  return !hasCompactRow(table);
}

/**
 * Says how many filters the pivot ignores, as a line above the rows. `LiveRegion` tells a screen
 * reader each new number.
 */
export default function PivotFilterNote() {
  const { ignoredFilters } = useLabels();
  const count = useTableValue(selectIgnoredRuleCount);
  const isInToolbar = useTableValue(hasSummary);
  if (count === 0 || isInToolbar) return null;
  return (
    // `dir` keeps the order of a text in another language than the page.
    <div
      dir="auto"
      className="border-b border-line px-(--edge-padding) py-2 text-sm text-muted tabular-nums print:hidden"
    >
      {ignoredFilters(count)}
    </div>
  );
}
