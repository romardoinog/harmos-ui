import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type RowSelectionModel } from "../types";
import changeRowSelection from "./change-row-selection";
import { type RowSelection } from "./create-row-selection";
import getRowsBetween from "./get-rows-between";
import isRowSelectable from "./is-row-selectable";
import { EMPTY_ROW_SELECTION, isSameRowSelection } from "./row-selection-model";

/** The rows between the first and the last row that a person chose. */
interface SelectedRange {
  startId: RowId;
  endId: RowId;
  /** The selection without the range, so a shorter range gives rows back. */
  base: RowSelectionModel;
  result: RowSelectionModel;
}

interface ExtendOptions {
  /** Null for the last chosen row. */
  fromId: RowId | null;
  /** Keeps the rows that were selected before the range. */
  keepsOthers: boolean;
}

/** Selects rows one after the other, and remembers where a range with Shift starts. */
export interface RowRange {
  /** Changes one row and keeps the others. */
  toggle: (id: RowId) => void;
  /** Selects only this row, or nothing if it was the only one. */
  toggleOnly: (id: RowId) => void;
  /** Selects up to a row. Returns false if there is no row to start from. */
  extend: (toId: RowId, options: ExtendOptions) => boolean;
  /** Lets the next range start where the last one ended. */
  restart: () => void;
}

/** Creates the way that clicks and keys change the selected rows. */
export default function createRowRange(
  table: Table,
  rows: RowSelection,
): RowRange {
  let range: SelectedRange | null = null;

  // The result comes from the change and not from `rows.get()`, which returns the old prop until
  // an app with `rowSelectionModel` passes the new one.
  function startAt(id: RowId, result: RowSelectionModel) {
    range = { startId: id, endId: id, base: result, result };
  }

  return {
    toggle(id) {
      startAt(id, rows.select([id], !rows.isSelected(id), false));
    },
    toggleOnly(id) {
      if (!isRowSelectable(table, id)) return;
      const only = changeRowSelection(table, EMPTY_ROW_SELECTION, [id], true);
      const isOnly = isSameRowSelection(only, rows.get());
      startAt(id, rows.set(isOnly ? EMPTY_ROW_SELECTION : only));
    },
    extend(toId, { fromId, keepsOthers }) {
      if (table.store.getProps().disableMultipleRowSelection === true) {
        return false;
      }
      const current = rows.get();
      const last = range;
      const isGoingOn =
        last != null && (fromId == null || last.endId === fromId);
      const startId = isGoingOn ? last.startId : fromId;
      const ids = startId == null ? null : getRowsBetween(table, startId, toId);
      if (startId == null || ids == null) return false;

      let base = EMPTY_ROW_SELECTION;
      if (keepsOthers) {
        // Another change since the last range, for example of the app, counts as a new base.
        const isUntouched =
          isGoingOn && isSameRowSelection(last.result, current);
        base = isUntouched ? last.base : current;
      }
      const result = rows.set(changeRowSelection(table, base, ids, true));
      range = { startId, endId: toId, base, result };
      return true;
    },
    restart() {
      if (range != null) startAt(range.endId, rows.get());
    },
  };
}
