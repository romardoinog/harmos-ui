import { type Table } from "../../../core/table";
import getRowSaver from "../../editing/utils/create-row-saver";
import { type RowId } from "../../rows/types";
import { type ClipboardPasteEnd } from "../types";
import dropRefusedValues from "./drop-refused-values";
import { type PasteData } from "./get-paste-targets";

/** The new values per row, by field. */
export type RowValues = ReadonlyMap<RowId, Readonly<Record<string, unknown>>>;

/** Collects the changed rows while a paste or a fill runs. */
export interface PasteResult {
  oldRows: Map<RowId, object>;
  newRows: Map<RowId, object>;
  createdRows: Map<RowId, object>;
}

/** Whether a column has a check of its own. Without one, the saves start in the same turn. */
function hasCheck({ selectors }: Table) {
  for (const column of selectors.columns().byField.values()) {
    if (column.preProcessEditCellProps != null) return true;
  }
  return false;
}

/** Saves the rows at the same time. A row that the app refuses keeps its values. */
export async function saveRowValues(
  table: Table,
  valuesById: RowValues,
  { oldRows, newRows }: PasteResult,
): Promise<void> {
  const saveRow = getRowSaver(table);
  const isChecked = hasCheck(table);
  const rows = [...valuesById];
  const results = await Promise.allSettled(
    rows.map(([id, values]) => {
      if (!isChecked) return saveRow(id, values);
      // The save enters the queue before the check ends, so an edit of that time comes later. Each
      // row has its own check, so a slow one holds no other row.
      return saveRow(id, values, dropRefusedValues(table, id, values));
    }),
  );
  rows.forEach(([id], index) => {
    const result = results[index];
    // `onProcessRowUpdateError` or `onDataSourceError` has the reason of a refusal.
    if (result?.status !== "fulfilled") return;
    const { oldRow, newRow } = result.value;
    if (Object.is(oldRow, newRow)) return;
    oldRows.set(id, oldRow);
    newRows.set(id, newRow);
  });
}

/**
 * Runs a paste or a fill between its two events, so the history records it as one step. The
 * second event also comes after an error, because the history waits for it.
 */
export default async function runPasteStep(
  { events }: Table,
  data: PasteData,
  run: (result: PasteResult) => Promise<void>,
): Promise<ClipboardPasteEnd> {
  const result: PasteResult = {
    oldRows: new Map(),
    newRows: new Map(),
    createdRows: new Map(),
  };
  events.publish("clipboardPasteStart", { data });
  try {
    await run(result);
  } catch (error) {
    // A callback of the app failed, for example `pastedValueParser`.
    console.error(error);
  } finally {
    events.publish("clipboardPasteEnd", result);
  }
  return result;
}
