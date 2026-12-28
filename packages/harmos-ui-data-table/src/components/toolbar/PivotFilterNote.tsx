import { useEffect, useEffectEvent, useRef } from "react";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { useAnnounce } from "../shell/shell-context";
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
 * Says how many filters the pivot ignores, as a line above the rows. In every layout, it also tells
 * a screen reader each new number, so it stays mounted without a text.
 */
export default function PivotFilterNote() {
  const { ignoredFilters } = useLabels();
  const announce = useAnnounce();
  const count = useTableValue(selectIgnoredRuleCount);
  const isInToolbar = useTableValue(hasSummary);
  const lastCountRef = useRef(count);

  const announceCount = useEffectEvent(() => {
    if (count === lastCountRef.current) return;
    lastCountRef.current = count;
    // The action that changed the number can have a text of its own, which must stay.
    if (count > 0) announce(ignoredFilters(count), true);
  });
  useEffect(() => announceCount(), [count]);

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
