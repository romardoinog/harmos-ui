import { useEffect } from "react";

import { useTable } from "../../core/table-context";
import { ROOT_ROW_ID } from "../../features/rows/types";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";

/** Tells a screen reader where a row moved or that it cannot move. Use it once per table. */
export default function useMoveAnnouncements(): void {
  const table = useTable();
  const announce = useAnnounce();
  const { rowMoved, rowNotMoved } = useLabels();

  useEffect(() => {
    const { api, events } = table;
    const stops = [
      events.subscribe("rowOrderChange", ({ targetIndex, newParent }) => {
        const parent = api.getRowNode(newParent ?? ROOT_ROW_ID);
        announce(rowMoved(targetIndex + 1, parent?.children?.length ?? 0));
      }),
      events.subscribe("rowMoveReject", () => announce(rowNotMoved)),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, [table, announce, rowMoved, rowNotMoved]);
}
