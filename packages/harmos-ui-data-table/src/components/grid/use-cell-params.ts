import { useMemo } from "react";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type RowId } from "../../features/rows/types";
import { type CellParams } from "../../types/column";
import { type DataTableProps } from "../../types/props";
import { type DataTableState } from "../../types/state";
import isSameObject from "../shell/is-same-object";

/** The state that no cell shows. A scroll, a drag or a new size then reads no cell again. */
const OTHER_STATE = {
  scrollTop: null,
  scrollStart: null,
  viewportWidth: null,
  viewportHeight: null,
  screenWindow: null,
  measuredRowHeights: null,
  measuredPanelHeights: null,
  rowSelectionModel: null,
  cellSelectionModel: null,
  fillPreview: null,
  columnDrag: null,
  rowDrag: null,
  openColumnMenu: null,
  openPanel: null,
} as const satisfies Partial<Record<keyof DataTableState, null>>;

interface CellSource {
  state: DataTableState;
  props: DataTableProps;
  columns: object;
}

const lastSources = new WeakMap<Table, CellSource>();

/** Returns what the cells read. It is the same object until a cell can show something else. */
function getCellSource(table: Table): CellSource {
  const next: CellSource = {
    state: table.store.getState(),
    props: table.store.getProps(),
    // The width of the table changes the columns, but not a state that counts here.
    columns: table.selectors.columns(),
  };
  const last = lastSources.get(table);
  if (last != null && isSameObject(last, next)) return last;
  const isSame =
    last != null &&
    last.props === next.props &&
    last.columns === next.columns &&
    isSameObject(
      { ...last.state, ...OTHER_STATE },
      { ...next.state, ...OTHER_STATE },
    );
  if (isSame) {
    // The next cell finds the new state at once, and compares no key.
    last.state = next.state;
    return last;
  }
  lastSources.set(table, next);
  return next;
}

/** Whether two values are equal. A `valueGetter` often creates an equal `Date` at each read. */
function isSameValue(a: unknown, b: unknown) {
  if (!(a instanceof Date && b instanceof Date)) return Object.is(a, b);
  return Object.is(a.getTime(), b.getTime());
}

function isSameParams(a: CellParams, b: CellParams) {
  // A change of the rows creates every node again, also the ones that stay equal.
  if (!isSameObject(a.rowNode, b.rowNode)) return false;
  if (!isSameValue(a.value, b.value)) return false;
  const compared = { rowNode: null, value: null };
  return isSameObject({ ...a, ...compared }, { ...b, ...compared });
}

function createReader(id: RowId, field: string) {
  let source: CellSource | null = null;
  let params: CellParams | null = null;
  return (table: Table) => {
    const nextSource = getCellSource(table);
    if (nextSource === source) return params;
    source = nextSource;
    const next = table.api.getCellParams(id, field);
    const isSame = params != null && next != null && isSameParams(params, next);
    if (!isSame) params = next;
    return params;
  };
}

/**
 * Returns the data of a cell, and renders again only if this cell changed. It is null while the
 * row or the column leaves the table.
 */
export default function useCellParams(
  id: RowId,
  field: string,
): CellParams | null {
  return useTableValue(useMemo(() => createReader(id, field), [id, field]));
}
