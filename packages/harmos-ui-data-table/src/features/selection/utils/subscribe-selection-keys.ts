import { type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { CHECK_FIELD } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { type CellCoordinates } from "../types";
import { type CellSelection } from "./create-cell-selection";
import { type RowRange } from "./create-row-range";
import { type RowSelection } from "./create-row-selection";

/** The parts of the selection that a key can change. */
interface SelectionParts {
  rows: RowSelection;
  range: RowRange;
  cells: CellSelection;
}

/** What the selection keys change: the cells, or else the rows. */
interface KeyTarget {
  toggle: (cell: CellCoordinates) => void;
  extend: (from: CellCoordinates, to: CellCoordinates) => void;
  selectAll: () => void;
  restartRange: () => void;
}

function toRowTarget(rows: RowSelection, range: RowRange): KeyTarget {
  return {
    toggle: ({ id }) => range.toggle(id),
    extend(from, to) {
      // The arrows to the left and to the right stay in the row.
      if (from.id === to.id) return;
      range.extend(to.id, { fromId: from.id, keepsOthers: true });
    },
    selectAll: () => rows.selectAll(true, false),
    restartRange: range.restart,
  };
}

function toCellTarget(
  { store }: Table,
  cells: CellSelection,
  rowTarget: KeyTarget,
): KeyTarget {
  return {
    toggle(cell) {
      const hasRows = store.getProps().rowSelection !== false;
      // The cell of the checkbox cannot be selected itself, so the key selects its row.
      if (cell.field === CHECK_FIELD && hasRows) rowTarget.toggle(cell);
      else cells.toggle(cell);
    },
    extend: cells.extend,
    selectAll: cells.selectPage,
    restartRange: cells.restartRange,
  };
}

/**
 * Selects with Shift and the space key, Shift and the arrows, and Ctrl and A. The focus decides
 * where an arrow goes, so the selection waits for the move that the same key press causes.
 */
export default function subscribeSelectionKeys(
  table: Table,
  { rows, range, cells }: SelectionParts,
): ReadonlyArray<() => void> {
  const { events, store } = table;
  const rowTarget = toRowTarget(rows, range);
  const cellTarget = toCellTarget(table, cells, rowTarget);
  let waiting: { event: TableDomEvent; from: CellCoordinates } | null = null;
  let hasKeyRange = false;

  function getTarget(): KeyTarget | null {
    const { cellSelection, rowSelection } = store.getProps();
    if (cellSelection === true) return cellTarget;
    return rowSelection === false ? null : rowTarget;
  }

  function handleKey(
    cell: CellCoordinates,
    event: KeyboardEvent & TableDomEvent,
  ) {
    const target = getTarget();
    waiting = null;
    if (target == null || event.altKey) return;
    const { key, shiftKey } = event;
    const isCommand = event.ctrlKey || event.metaKey;

    if (key === "Shift") {
      // A key that stays down repeats itself, and only the first press counts.
      if (hasKeyRange && !event.repeat) target.restartRange();
      hasKeyRange = false;
    } else if (key === " " && shiftKey && !isCommand) {
      target.toggle(cell);
      event.preventDefault();
      event.defaultTablePrevented = true;
    } else if (key.startsWith("Arrow") && shiftKey && !isCommand) {
      waiting = { event, from: cell };
    } else if (key.toLowerCase() === "a" && isCommand && !shiftKey) {
      target.selectAll();
      event.preventDefault();
      event.defaultTablePrevented = true;
    }
  }

  return [
    events.subscribe("cellKeyDown", ({ params, event }) => {
      if (event.defaultTablePrevented === true) return;
      if (params.cellMode !== "view") return;
      handleKey({ id: params.id, field: params.field }, event);
    }),
    events.subscribe("focusChange", (to, event) => {
      const last = waiting;
      if (last == null || event !== last.event) return;
      waiting = null;
      if (to?.kind !== "cell") return;
      getTarget()?.extend(last.from, { id: to.id, field: to.field });
      hasKeyRange = true;
    }),
  ];
}
