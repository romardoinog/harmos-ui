import { type Table } from "../../../core/table";
import { type Drafts } from "./create-drafts";
import { getUnitKey } from "./create-mode-sync";
import { type SaveRow } from "./create-row-saver";
import { getRowDrafts } from "./draft-state";
import { type EditUnit } from "./mode-models";

/** How a unit stops to edit. */
export interface StopOptions {
  ignoreModifications?: boolean;
  /** Moves the focus to the row below after the save. */
  movesDown?: boolean;
}

/** Saves the drafts of a cell or a row, and ends its edit mode. */
export interface UnitCloser {
  /** Whether the unit waits for its save. */
  isClosing: (unit: EditUnit) => boolean;
  close: (unit: EditUnit, options: StopOptions) => Promise<void>;
  /** Forgets the saves of a row that is gone, so their end changes no later edit of the same id. */
  forgetRow: (id: string) => void;
}

/** Moves the focus down, but only if it is still in the cell or the row that was edited. */
function moveFocusDown(table: Table, { id, field }: EditUnit) {
  const { focused } = table.store.getState();
  if (focused?.kind !== "cell" || focused.id !== id) return;
  if (field != null && focused.field !== field) return;
  const rowIds = table.selectors.pageRowIds();
  const index = rowIds.indexOf(id);
  const nextId = index === -1 ? null : (rowIds[index + 1] ?? null);
  if (nextId != null) table.api.setCellFocus(nextId, focused.field);
}

/** Creates the end of an edit. A value that is not valid, or a failed save, keeps the edit open. */
export default function createUnitCloser(
  table: Table,
  {
    drafts,
    saveRow,
    onDone,
    onRefused,
  }: {
    drafts: Drafts;
    saveRow: SaveRow;
    onDone: (unit: EditUnit) => void;
    onRefused: (unit: EditUnit) => void;
  },
): UnitCloser {
  // The model makes a new unit for each change, so the object also tells two edits of a cell apart.
  const closing = new Map<string, EditUnit>();

  async function save({ id, field }: EditUnit) {
    const fields =
      field == null ? Object.keys(getRowDrafts(table, id) ?? {}) : [field];
    try {
      if (!(await drafts.settle(id, fields))) return false;
      await saveRow(id, drafts.getChangedValues(id, fields));
      return true;
    } catch {
      // `onProcessRowUpdateError` or `onDataSourceError` has the error. The edit goes on.
      return false;
    }
  }

  return {
    isClosing: (unit) => closing.has(getUnitKey(unit)),
    async close(unit, { ignoreModifications, movesDown }) {
      const key = getUnitKey(unit);
      if (closing.has(key)) return;
      if (ignoreModifications === true) {
        onDone(unit);
        return;
      }
      closing.set(key, unit);
      const { activeElement } = document;
      const isSaved = await save(unit);
      // The row left the table during the save, and it can be back with a new edit.
      if (closing.get(key) !== unit) return;
      closing.delete(key);
      if (!isSaved) {
        onRefused(unit);
        return;
      }
      // The formula bar has the focus outside of the grid, so `hasFocus` alone does not tell.
      const keepsFocus =
        table.store.getState().hasFocus ||
        document.activeElement === activeElement;
      onDone(unit);
      if (movesDown === true && keepsFocus) moveFocusDown(table, unit);
    },
    forgetRow(rowId) {
      for (const [key, { id }] of closing) {
        if (String(id) === rowId) closing.delete(key);
      }
    },
  };
}
