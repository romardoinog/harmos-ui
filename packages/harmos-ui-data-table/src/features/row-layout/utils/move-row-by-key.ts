import { type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import { type CellParams } from "../../../types/column";
import { type RowId } from "../../rows/types";
import canReorderRow from "./can-reorder-row";
import getRowMove, { type RowMove } from "./get-row-move";
import { moveAmongSiblings } from "./move-row";
import { scrollToRowOfPage } from "./scroll-table";

const UP_KEYS: ReadonlySet<string> = new Set(["ArrowUp", "Home"]);
const DOWN_KEYS: ReadonlySet<string> = new Set(["ArrowDown", "End"]);

/** Returns the move that a key asks for on the page. Null if the row cannot move there. */
function getKeyMove(table: Table, id: RowId, key: string): RowMove | null {
  // In a tree, one key cannot say whether the row goes next to or into another row.
  if (table.selectors.rowTree().isNested) return null;
  if (!canReorderRow(table, id)) return null;

  const pageIds = table.selectors.pageRowIds();
  const index = pageIds.indexOf(id);
  if (index === -1) return null;
  const isUp = UP_KEYS.has(key);
  const isToEnd = key === "Home" || key === "End";
  const step = isUp ? -1 : 1;
  let lastMove: RowMove | null = null;
  for (let next = index + step; ; next += step) {
    const targetId = pageIds[next];
    if (targetId === undefined) break;
    const move = getRowMove(table, id, targetId, isUp ? "above" : "below");
    if (move == null) break;
    lastMove = move;
    if (!isToEnd) break;
  }
  return lastMove;
}

/** Moves the focused row with Alt and an arrow, or with Alt and Home or End, on its page. */
export default function moveRowByKey(
  table: Table,
  { id, cellMode }: CellParams,
  event: KeyboardEvent & TableDomEvent,
): void {
  if (event.defaultTablePrevented === true || !event.altKey) return;
  if (!UP_KEYS.has(event.key) && !DOWN_KEYS.has(event.key)) return;
  if (cellMode === "edit") return;
  if (table.store.getProps().rowReordering !== true) return;
  // The browser would scroll, or open the start page with Alt and Home.
  event.preventDefault();
  event.defaultTablePrevented = true;
  const move = getKeyMove(table, id, event.key);
  if (move == null) {
    table.events.publish("rowMoveReject", { id });
    return;
  }
  moveAmongSiblings(table, move);
  scrollToRowOfPage(table, table.selectors.pageRowIds().indexOf(id));
}
