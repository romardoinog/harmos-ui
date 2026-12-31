import { type Table } from "../../../core/table";
import { type FocusTarget } from "../types";
import getFocusGrid, { type CellTarget, getCellAt } from "./get-focus-grid";
import { getHeaderTargets } from "./header-targets";
import isSameTarget from "./is-same-target";

/** Walks cell by cell and goes on in the next row. It leaves out each cell that does not show. */
function getNextCell(
  table: Table,
  from: CellTarget,
  step: 1 | -1,
): CellTarget | null {
  const grid = getFocusGrid(table);
  const { length } = grid.fields;
  const row = grid.rowIds.indexOf(from.id);
  const column = grid.fields.indexOf(from.field);
  if (row === -1 || column === -1) return null;
  let place = row * length + column + step;
  while (place >= 0 && place < grid.rowIds.length * length) {
    const nextRow = Math.floor(place / length);
    const nextColumn = place % length;
    const next = getCellAt(table, grid, nextRow, nextColumn);
    // For a cell that does not show, `getCellAt` returns another one.
    const isShown =
      next?.id === grid.rowIds[nextRow] &&
      next?.field === grid.fields[nextColumn];
    if (isShown) return next;
    place += step;
  }
  return null;
}

/** Returns where Tab goes with `tabNavigation`. Null leaves the key to the page. */
export default function getTabTarget(
  table: Table,
  from: FocusTarget,
  isBackwards: boolean,
): FocusTarget | null {
  const { tabNavigation = "none" } = table.store.getProps();
  if (tabNavigation === "none") return null;
  const walksHeader = tabNavigation !== "content";
  const walksCells = tabNavigation !== "header";
  const step = isBackwards ? -1 : 1;

  if (from.kind === "cell") {
    const next = walksCells ? getNextCell(table, from, step) : null;
    if (next != null || !isBackwards || !walksHeader) return next;
    return getHeaderTargets(table).at(-1) ?? null;
  }
  if (walksHeader) {
    const targets = getHeaderTargets(table);
    const index = targets.findIndex((target) => isSameTarget(target, from));
    const next = targets[index + step] ?? null;
    if (index !== -1 && next != null) return next;
  }
  if (isBackwards || !walksCells) return null;
  return getCellAt(table, getFocusGrid(table), 0, 0);
}
