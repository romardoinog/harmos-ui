import { type Table } from "../../../core/table";
import { isControlClick, isControlKey } from "./is-control-event";

/**
 * Runs the callbacks of the app before the features, so the app can prevent what they do. Returns
 * the functions that end the subscriptions.
 */
export default function subscribeCallbacks({
  events,
  store,
}: Table): ReadonlyArray<() => void> {
  const isFirst = { isFirst: true };
  const { getProps } = store;
  return [
    events.subscribe(
      "cellClick",
      ({ params, event }) => getProps().onCellClick?.(params, event),
      isFirst,
    ),
    events.subscribe(
      "cellDoubleClick",
      ({ params, event }) => getProps().onCellDoubleClick?.(params, event),
      isFirst,
    ),
    events.subscribe(
      "cellKeyDown",
      ({ params, event }) => {
        getProps().onCellKeyDown?.(params, event);
        if (params.cellMode === "view" && isControlKey(event)) {
          event.defaultTablePrevented = true;
        }
      },
      isFirst,
    ),
    events.subscribe(
      "rowClick",
      ({ params, event }) => {
        // The click belongs to the control, so the row is not selected either.
        if (isControlClick(event)) event.defaultTablePrevented = true;
        else getProps().onRowClick?.(params, event);
      },
      isFirst,
    ),
    events.subscribe(
      "rowDoubleClick",
      ({ params, event }) => {
        if (!isControlClick(event)) {
          getProps().onRowDoubleClick?.(params, event);
        }
      },
      isFirst,
    ),
  ];
}
