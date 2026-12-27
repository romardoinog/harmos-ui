import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type FocusTarget } from "../types";
import getFocusGrid, {
  type CellTarget,
  getCellAt,
  readGridInput,
} from "./get-focus-grid";
import { findTitle, getDrawnTitle, type HeaderTarget } from "./header-targets";

/** Returns the index, or the last one if the list got shorter. */
function getNearestIndex({ length }: ReadonlyArray<unknown>, index: number) {
  return Math.min(index, length - 1);
}

/**
 * Returns a function that moves the focus to a neighbour if its cell or its title does not show any
 * more, for example after a filter. Without it, no part of the table would take the Tab key.
 */
export default function createFocusRepair(
  table: Table,
  move: (target: FocusTarget | null) => void,
): () => void {
  const { getState } = table.store;
  let lastRowIndex = 0;
  let lastFieldIndex = 0;

  function findShownCell({ id, field }: CellTarget): FocusTarget | null {
    const grid = getFocusGrid(table);
    const { rowIds, fields } = grid;
    const rowIndex = rowIds.indexOf(id);
    const fieldIndex = fields.indexOf(field);
    if (rowIndex !== -1) lastRowIndex = rowIndex;
    if (fieldIndex !== -1) lastFieldIndex = fieldIndex;
    return getCellAt(
      table,
      grid,
      getNearestIndex(rowIds, lastRowIndex),
      getNearestIndex(fields, lastFieldIndex),
    );
  }

  function findShownTitle(target: HeaderTarget): FocusTarget | null {
    const { fields } = getFocusGrid(table);
    const index = fields.indexOf(target.field);
    if (index !== -1) {
      lastFieldIndex = index;
      const drawn = getDrawnTitle(table, target);
      if (drawn != null) return drawn;
    }
    const start = getNearestIndex(fields, lastFieldIndex);
    // Without any title, null gives the Tab key to the first cell in view.
    return (
      findTitle(table, "header", start, 1) ??
      findTitle(table, "header", start, -1)
    );
  }

  const selectShownTarget = createSelector(
    (source: Table) => ({
      focused: source.store.getState().focused,
      ...readGridInput(source),
    }),
    ({ focused }) => {
      if (focused == null) return null;
      if (focused.kind === "cell") return findShownCell(focused);
      return findShownTitle(focused);
    },
  );

  return () => {
    if (getState().focused != null) move(selectShownTarget(table));
  };
}
