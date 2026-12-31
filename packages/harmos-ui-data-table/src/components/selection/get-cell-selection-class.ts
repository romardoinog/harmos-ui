import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import addPinnedRowIds from "../../core/utils/add-pinned-row-ids";
import showsCards from "../../core/utils/shows-cards";
import { getDraft } from "../../features/editing/utils/draft-state";
import { type RowId } from "../../features/rows/types";
import { type CellSelectionModel } from "../../features/selection/types";
import { isEditorFloating } from "../editors/get-editor-kind";

/** The editor covers the neighbour cells, and stays below the titles. */
const FLOATING_CLASS = "overflow-visible z-2 data-pinned:z-2";

const TINT_CLASS =
  "bg-(--row-bg) [--row-bg:color-mix(in_srgb,var(--color-accent)_9%,var(--color-card))]";

/**
 * The outline stands in the cell, because the cell cuts what stands outside. It takes the corner of
 * a cell in a corner of the table. It leaves out the focused cell, where a focus ring of another
 * colour or width would show beside it.
 */
const EDGE_CLASS =
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border-accent focus:after:border-transparent";

// Tailwind finds a class name only if a space or a quote follows it.
const PREVIEW_CLASS = `${EDGE_CLASS} after:border-dashed`;

/** Returns the index of each shown row and column, so a cell finds its neighbours at once. */
const selectIndexes = createSelector(
  ({ selectors, store }: Table) => ({
    pageRowIds: selectors.pageRowIds(),
    pinnedRows: store.getProps().pinnedRows,
    fields: selectors.columns().visibleFields,
  }),
  ({ pageRowIds, fields }, table) => {
    const rowIds = addPinnedRowIds(table, pageRowIds);
    return {
      rowIds,
      fields,
      rows: new Map(rowIds.map((id, index) => [id, index])),
      columns: new Map(fields.map((field, index) => [field, index])),
    };
  },
);

/** Returns the lines of a cell at the edge of its range. Two cells of one range have none between. */
function getEdges(
  table: Table,
  model: CellSelectionModel,
  id: RowId,
  field: string,
) {
  const { rowIds, fields, rows, columns } = selectIndexes(table);
  const has = (rowId: RowId | undefined, cellField: string | undefined) => {
    if (rowId === undefined || cellField === undefined) return false;
    return model.get(rowId)?.has(cellField) === true;
  };
  const row = rows.get(id) ?? -1;
  const column = columns.get(field) ?? -1;
  const hasPrevious = has(id, fields[column - 1]);
  const hasNext = has(id, fields[column + 1]);
  let edges = "";
  // The columns of a card stand below each other, and its rows never touch.
  if (showsCards(table)) {
    edges = " after:border-x-2";
    if (!hasPrevious) edges += " after:border-t-2";
    if (!hasNext) edges += " after:border-b-2";
    return edges;
  }
  if (!has(rowIds[row - 1], field)) edges += " after:border-t-2";
  if (!has(rowIds[row + 1], field)) edges += " after:border-b-2";
  if (!hasPrevious) edges += " after:border-s-2";
  if (!hasNext) edges += " after:border-e-2";
  return edges;
}

function getEditClass(table: Table, id: RowId, field: string) {
  const draft = getDraft(table, id, field);
  if (draft == null) return null;
  const isFloating = isEditorFloating(table, { id, field }, draft.value);
  return isFloating ? FLOATING_CLASS : "";
}

/** Whether the cell is the only selected one, and the keys have moved the focus away from it. */
function isLeftBehind(
  table: Table,
  model: CellSelectionModel,
  id: RowId,
  field: string,
) {
  const { focused } = table.store.getState();
  if (model.size !== 1 || model.get(id)?.size !== 1) return false;
  return (
    focused?.kind === "cell" && !(focused.id === id && focused.field === field)
  );
}

/** Returns the classes of a cell that is selected, or that a fill would change. */
export default function getCellSelectionClass(
  table: Table,
  id: RowId,
  field: string,
): string {
  const editClass = getEditClass(table, id, field);
  if (editClass != null) return editClass;
  const { api, store } = table;
  if (store.getProps().cellSelection !== true) return "";
  const { fillPreview } = store.getState();
  const isFilled = fillPreview?.get(id)?.has(field) === true;
  if (!isFilled && !api.isCellSelected(id, field)) return "";

  const place = showsCards(table) ? " relative" : "";
  if (isFilled) {
    return `${PREVIEW_CLASS}${getEdges(table, fillPreview, id, field)}${place}`;
  }
  const model = api.getCellSelectionModel();
  // The focus has an outline too, and two of them would not say where a person works.
  if (isLeftBehind(table, model, id, field)) return `${TINT_CLASS}${place}`;
  return `${TINT_CLASS} ${EDGE_CLASS}${getEdges(table, model, id, field)}${place}`;
}
