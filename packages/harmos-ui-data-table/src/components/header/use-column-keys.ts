import { type KeyboardEvent, useEffect } from "react";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import { type HeaderEvent } from "../../features/focus/types";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import { canPersonOpenMenu } from "./ColumnMenu";

function openMenuByKey(
  table: Table,
  { field, event }: HeaderEvent<KeyboardEvent>,
) {
  if (event.defaultTablePrevented === true || event.key !== "Enter") return;
  if (!event.ctrlKey && !event.metaKey) return;
  // The browser would also click the button in the title, which sorts.
  event.preventDefault();
  if (canPersonOpenMenu(table, field)) table.api.showColumnMenu(field);
}

/**
 * Opens the menu of a title with Ctrl or Cmd and Enter, and tells a screen reader the new width or
 * place of a column. Use it once per table.
 */
export default function useColumnKeys(): void {
  const table = useTable();
  const announce = useAnnounce();
  const { columnResized, columnMoved, columnMoveRejected } = useLabels();

  useEffect(() => {
    const { api, events } = table;
    const getTitle = (field: string) => api.getColumn(field)?.headerName;
    const stops = [
      events.subscribe("headerKeyDown", (params) =>
        openMenuByKey(table, params),
      ),
      events.subscribe("columnResize", ({ field, width }, event) => {
        const title = getTitle(field);
        // Only a key sends its browser event. A drag would announce a width for each pixel.
        if (event == null || title == null) return;
        announce(columnResized(title, Math.round(width)));
      }),
      events.subscribe("columnOrderChange", ({ field }) => {
        const title = getTitle(field);
        const index = api.getColumnIndex(field);
        if (title == null || index === -1) return;
        const { length } = api.getVisibleColumns();
        announce(columnMoved(title, index + 1, length));
      }),
      events.subscribe("columnMoveReject", ({ field }) => {
        const title = getTitle(field);
        if (title != null) announce(columnMoveRejected(title));
      }),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, [table, announce, columnResized, columnMoved, columnMoveRejected]);
}
