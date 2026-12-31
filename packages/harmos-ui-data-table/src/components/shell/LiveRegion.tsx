import { useEffect, useState } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { type SortItem, type SortModel } from "../../features/sorting/types";
import selectIgnoredRuleCount from "../toolbar/select-ignored-rule-count";
import { useShell } from "./shell-context";
import useCountAnnouncements from "./use-count-announcements";
import useLabels from "./use-labels";

/** Returns the column whose sort is new, or the one that left the sort. */
function getChange(
  last: SortModel,
  next: SortModel,
): { field: string; sort: SortItem["sort"] | null } | null {
  for (const { field, sort } of next) {
    const isKnown = last.some((item) => {
      return item.field === field && item.sort === sort;
    });
    if (!isKnown) return { field, sort };
  }
  const gone = last.find(
    ({ field }) => !next.some((item) => item.field === field),
  );
  return gone == null ? null : { field: gone.field, sort: null };
}

/**
 * Says how many filters a pivot ignores after each change of the number. `announce` replaces its last
 * text, so this one has an element of its own and stays beside the text of the action that caused it.
 */
function IgnoredFiltersRegion() {
  const { ignoredFilters } = useLabels();
  const count = useTableValue(selectIgnoredRuleCount);
  // Empty until the first change, because a screen reader can miss a text that comes with its element.
  const [startCount, setStartCount] = useState<number | null>(count);
  if (startCount != null && startCount !== count) setStartCount(null);
  const hasText = startCount == null && count > 0;
  return (
    <div aria-live="polite" className="sr-only">
      {hasText ? ignoredFilters(count) : null}
    </div>
  );
}

/**
 * The elements that a screen reader watches. The first one holds each text of `announce`, and also
 * says each new sort, selected count and page.
 */
export default function LiveRegion() {
  const { api, events } = useTable();
  const { announce, liveRegionRef } = useShell();
  const { sortedBy } = useLabels();
  useCountAnnouncements();

  useEffect(() => {
    let last = api.getSortModel();
    return events.subscribe("sortModelChange", (model) => {
      const change = getChange(last, model);
      last = model;
      const column = change == null ? null : api.getColumn(change.field);
      if (change == null || column == null) return;
      announce(sortedBy(column.headerName, change.sort));
    });
  }, [api, events, announce, sortedBy]);

  return (
    <>
      <div ref={liveRegionRef} aria-live="polite" className="sr-only" />
      <IgnoredFiltersRegion />
    </>
  );
}
