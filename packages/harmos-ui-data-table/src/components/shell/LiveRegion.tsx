import { useEffect } from "react";

import { useTable } from "../../core/table-context";
import { type SortItem, type SortModel } from "../../features/sorting/types";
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

/** The element that a screen reader watches. It also says each new sort, selected count and page. */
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

  return <div ref={liveRegionRef} aria-live="polite" className="sr-only" />;
}
