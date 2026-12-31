import { type Table } from "../../core/table";
import getRowSaver from "../../features/editing/utils/create-row-saver";
import {
  getValueToSave,
  isUnfitNumber,
  parseEnteredValue,
} from "../../features/editing/utils/entered-values";
import { getRowSaves } from "../../features/editing/utils/row-saves";
import { type RowId } from "../../features/rows/types";
import { type CellCoordinates } from "../../features/selection/types";
import { getCellCopyText } from "../../features/selection/utils/get-copy-text";
import parsePastedValue from "../../features/selection/utils/parse-pasted-value";
import { type ColumnState, type ColumnType } from "../../types/column";
import { hasCellFormulas } from "../editors/get-editor-kind";
import { type SaveTry } from "./save-tries";

/** The types whose value is the text itself or a number. The others show their formatted text. */
const PLAIN_TYPES: ReadonlySet<ColumnType> = new Set([
  "string",
  "longText",
  "number",
  "custom",
]);

/** Whether a person can type the value of a cell while its own editor is open. */
export function isPlainType(type: ColumnType): boolean {
  return PLAIN_TYPES.has(type);
}

/** Returns what the bar shows for a cell without an editor: its formula, or its value. */
export function getBarText(table: Table, cell: CellCoordinates | null): string {
  const { api } = table;
  const column = cell == null ? null : api.getColumn(cell.field);
  if (cell == null || column == null) return "";
  const { id, field } = cell;
  if (hasCellFormulas(table, column)) {
    const formula = api.getFormulaResult(id, field);
    if (formula != null) return api.toShownFormula(formula.source, cell);
  }
  return getCellCopyText(table, cell, isPlainType(column.type));
}

/** Turns the text of the bar into the value of the cell. Null if the column cannot read it. */
function readBarText(
  table: Table,
  column: ColumnState,
  { id, row }: { id: RowId; row: object },
  text: string,
): { value: unknown } | null {
  if (!isPlainType(column.type)) {
    return parsePastedValue(table, column, { id, row, origin: null }, text);
  }
  const value = parseEnteredValue(table, column, row, text);
  return isUnfitNumber(table, column, value) ? null : { value };
}

/**
 * Reads the text and runs the check of the column. The error is the message for a text that is not
 * valid. A parser or a check that fails itself refuses the text too.
 */
async function checkBarText(
  table: Table,
  { id, field }: CellCoordinates,
  text: string,
  unfitValue: string,
): Promise<{ value: unknown; error: string | null }> {
  const refused = { value: null, error: unfitValue };
  const column = table.api.getColumn(field);
  const row = table.api.getRow(id);
  if (column == null || row == null) return refused;
  try {
    const entered = readBarText(table, column, { id, row }, text);
    if (entered == null) return refused;
    const checked = await column.preProcessEditCellProps?.({
      id,
      row,
      props: { value: entered.value },
      hasChanged: true,
      otherFieldsProps: {},
    });
    const error = checked?.error;
    if (error === true) return refused;
    return {
      value: getValueToSave(table, id, column, entered.value),
      error: typeof error === "string" && error !== "" ? error : null,
    };
  } catch {
    return refused;
  }
}

/** How a save of the bar ended. The error is the message for a text that is not valid. */
interface BarSave {
  isSaved: boolean;
  error: string | null;
}

/** Saves the text of the bar in its cell, after the check of the column, if nothing stopped it. */
export async function saveBarText(
  table: Table,
  saveTry: SaveTry,
  text: string,
  unfitValue: string,
): Promise<BarSave> {
  const { id, field } = saveTry.cell;
  const checked = await checkBarText(table, saveTry.cell, text, unfitValue);
  const { value, error } = checked;
  if (error != null) return { isSaved: false, error };

  const values = { [field]: value };
  const before = getRowSaves(table).running.get(id) ?? null;
  let isStarted = false;
  /** An edit of the cell from the time of the check can still save, and it is newer than the text. */
  async function getWantedValues() {
    if (before != null) await Promise.allSettled([before]);
    isStarted = !saveTry.isStopped;
    return isStarted ? values : {};
  }

  try {
    // The save enters the queue of the row now, so an edit that comes later also saves later.
    await getRowSaver(table)(id, values, getWantedValues());
    return { isSaved: isStarted, error: null };
  } catch {
    // The table has given the error to `onProcessRowUpdateError`. The bar only keeps the text.
    return { isSaved: false, error: null };
  }
}
