import { useEffect, useEffectEvent, useRef } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import selectResultCount from "./select-result-count";

/**
 * Tells a screen reader how many rows a new filter or search leaves, for example "14 of 240 rows".
 * New rows under the same filter say nothing, because they can arrive every second.
 */
export default function useResultAnnouncement(): void {
  const { events } = useTable();
  const announce = useAnnounce();
  const { resultCount } = useLabels();
  const result = useTableValue(selectResultCount);
  const hasNewFilterRef = useRef(false);

  useEffect(
    () =>
      events.subscribe("filterModelChange", () => {
        hasNewFilterRef.current = true;
      }),
    [events],
  );

  // An app that controls the model passes it back later, so the event itself comes too early.
  const announceResult = useEffectEvent(() => {
    if (!hasNewFilterRef.current) return;
    hasNewFilterRef.current = false;
    // Without a row, the table shows and announces that nothing matches.
    if (result == null || result.shown === 0) return;
    announce(resultCount(result.shown, result.total));
  });
  useEffect(() => announceResult(), [result]);
}
