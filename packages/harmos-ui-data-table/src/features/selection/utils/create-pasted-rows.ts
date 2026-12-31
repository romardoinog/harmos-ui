import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { getShownRow, isRemoval } from "../../editing/utils/saved-row";
import { type RowId } from "../../rows/types";
import { type PasteData, type PasteTargets } from "./get-paste-targets";
import parsePastedValue from "./parse-pasted-value";

/** Whether a paste can add rows. A server or a tree decides itself where a row belongs. */
export function canCreateRows({ api, store }: Table): boolean {
  const props = store.getProps();
  return (
    props.clipboardPasteOptions?.createRows != null &&
    props.dataSource == null &&
    props.paginationMode !== "server" &&
    props.treeData !== true &&
    api.getRowGroupingModel().length === 0 &&
    !api.isPivotActive()
  );
}

function setValue(row: object, column: ColumnState, value: unknown): object {
  if (column.valueSetter != null) return column.valueSetter(value, row, column);
  return { ...row, [column.field]: value };
}

/** Puts the texts into a new row. Null if no cell takes a text. */
function fillRow(
  table: Table,
  createdRow: object,
  fields: ReadonlyArray<string>,
  texts: ReadonlyArray<string>,
): object | null {
  const id = table.api.getRowId(createdRow);
  let row = createdRow;
  let hasValue = false;
  texts.forEach((text, index) => {
    const column = table.api.getColumn(fields[index] ?? "");
    if (column?.editable !== true || column.type === "actions") return;
    const target = { id, row, origin: null };
    const parsed = parsePastedValue(table, column, target, text);
    if (parsed == null) return;
    row = setValue(row, column, parsed.value);
    hasValue = true;
  });
  return hasValue ? row : null;
}

/** Asks the app to save a new row. Null if the app refuses or deletes it. */
async function saveNewRow(table: Table, newRow: object, createdRow: object) {
  const { processRowUpdate, onProcessRowUpdateError } = table.store.getProps();
  if (processRowUpdate == null) return newRow;
  const rowId = table.api.getRowId(createdRow);
  try {
    const result = await processRowUpdate(newRow, createdRow, { rowId });
    // The app kept the old row, so the pasted values must not stay.
    if (Object.is(result, createdRow)) return createdRow;
    // The app can answer with a part of the row, for example with the id of the server.
    return isRemoval(result) ? null : getShownRow(result, newRow);
  } catch (error) {
    if (onProcessRowUpdateError == null) console.error(error);
    else onProcessRowUpdateError(error);
    return null;
  }
}

/** Adds rows for the part of a paste that is longer than the table. Returns them by id. */
export default async function createPastedRows(
  table: Table,
  {
    extraData,
    fields,
  }: Pick<PasteTargets, "fields"> & { extraData: PasteData },
): Promise<ReadonlyMap<RowId, object>> {
  const { clipboardPasteOptions } = table.store.getProps();
  const created = await clipboardPasteOptions?.createRows?.({
    count: extraData.length,
    data: extraData,
  });
  const saved = await Promise.all(
    (created ?? []).slice(0, extraData.length).map((createdRow, index) => {
      const row = fillRow(table, createdRow, fields, extraData[index] ?? []);
      return row == null ? null : saveNewRow(table, row, createdRow);
    }),
  );
  const rows = new Map<RowId, object>();
  for (const row of saved) {
    if (row == null) continue;
    const id = table.api.getRowId(row);
    // An update with a known id would change that row and not add one.
    if (table.api.getRow(id) == null && !rows.has(id)) rows.set(id, row);
  }
  if (rows.size > 0) table.api.updateRows([...rows.values()]);
  return rows;
}
