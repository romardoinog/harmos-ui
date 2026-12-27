import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import isForwardArrow from "../../../core/utils/is-forward-arrow";
import getColumnMoveTargets from "./get-column-move-targets";

/** The part of a key press that decides a move. */
interface MoveKeyEvent extends TableDomEvent {
  key: string;
  altKey: boolean;
  preventDefault: () => void;
}

/** Picks the index for a key. The targets go up, and one of them is the current index. */
function getTarget(
  table: Table,
  key: string,
  targets: ReadonlyArray<number>,
  current: number,
): number | null {
  if (key === "Home") return targets.at(0) ?? null;
  if (key === "End") return targets.at(-1) ?? null;
  // The arrows follow what a person sees.
  const step = isForwardArrow(table, key) ? 1 : -1;
  return targets[targets.indexOf(current) + step] ?? null;
}

/** Moves a column with Alt and one of the keys, one place per key press or to the end. */
export default function moveColumnByKey(
  table: Table,
  field: string,
  event: MoveKeyEvent,
  keys: ReadonlySet<string>,
): void {
  if (event.defaultTablePrevented === true) return;
  if (!event.altKey || !keys.has(event.key)) return;
  if (table.store.getProps().disableColumnReorder === true) return;
  // Alt with an arrow is also "back" in a browser, and must not move the focus.
  event.preventDefault();
  event.defaultTablePrevented = true;

  const targets = getColumnMoveTargets(table, field);
  const current = table.api.getColumnIndex(field, false);
  const target = getTarget(table, event.key, targets, current);
  if (target == null || target === current) {
    table.events.publish("columnMoveReject", { field });
    return;
  }
  table.api.setColumnIndex(field, target);
}
