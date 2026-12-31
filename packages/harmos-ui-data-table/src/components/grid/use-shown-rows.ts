import { useSyncExternalStore } from "react";

import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import { HAS_LAYOUT } from "../shell/has-layout";
import { hasShownColumn } from "./control-columns";
import selectPageRowIndexes from "./select-page-row-indexes";

const NO_INDEXES: ReadonlyArray<number> = [];

/**
 * Whether the rows can render. The browser first measures the frame, so a long table never puts
 * all of its rows in the page. A server and a test have no size, and render them at once.
 */
function useCanDrawRows(): boolean {
  const { store } = useTable();
  return useSyncExternalStore(
    store.subscribe,
    () => !HAS_LAYOUT || store.getState().viewportHeight > 0,
    // The first render in the browser must equal the HTML of the server.
    () => true,
  );
}

/** Lists the rows that stay in the page while they are out of view: focused, or in edit mode. */
const selectKeptIndexes = createSelector(
  (table: Table) => {
    const { focused, editRows } = table.store.getState();
    return {
      focusedId: focused?.kind === "cell" ? focused.id : null,
      editRows,
      // `compute` does not read it. As an input, it makes a new page order compute again.
      rowIds: table.selectors.pageRowIds(),
    };
  },
  ({ focusedId, editRows }, table): ReadonlyArray<number> => {
    // `editRows` is an object, so its keys are texts.
    const keys = new Set(Object.keys(editRows));
    if (focusedId != null) keys.add(String(focusedId));
    if (keys.size === 0) return NO_INDEXES;
    const pageIndexes = selectPageRowIndexes(table);
    const indexes: Array<number> = [];
    for (const key of keys) {
      const textIndex = pageIndexes.get(key);
      if (textIndex !== undefined) indexes.push(textIndex);
      // The key "5" also stands for the number 5, but "05" and "" stand for no number.
      const id = Number(key);
      if (String(id) !== key) continue;
      const numberIndex = pageIndexes.get(id);
      if (numberIndex !== undefined) indexes.push(numberIndex);
    }
    return indexes.sort((a, b) => a - b);
  },
);

/** Adds the rows whose cells reach down into the first row of a range. */
function addSpanOrigins(table: Table, indexes: Set<number>, first: number) {
  const { spans, pageRowIds, columns } = table.selectors;
  if (table.store.getProps().rowSpanning !== true || first === 0) return;
  const id = pageRowIds()[first];
  if (id === undefined) return;
  for (const field of columns().visibleFields) {
    const origin = spans().getOrigin(id, field);
    if (origin == null || origin.id === id) continue;
    const index = selectPageRowIndexes(table).get(origin.id);
    if (index !== undefined) indexes.add(index);
  }
}

/**
 * Returns the indexes of the rows of the page to draw, in order: the render range of the engine,
 * and the rows outside of it that must stay in the page.
 */
export default function useShownRows(): ReadonlyArray<number> {
  const table = useTable();
  const canDraw = useCanDrawRows();
  const range = useTableValue(({ selectors }) => selectors.renderRange());
  const keptIndexes = useTableValue(selectKeptIndexes);
  const hasColumn = useTableValue(hasShownColumn);
  // Without a column, "No columns" stands in place of the rows.
  if (!canDraw || !hasColumn) return NO_INDEXES;

  const indexes = new Set(keptIndexes);
  addSpanOrigins(table, indexes, range.firstRowIndex);
  for (let i = range.firstRowIndex; i < range.lastRowIndex; i++) indexes.add(i);
  return [...indexes].sort((a, b) => a - b);
}
