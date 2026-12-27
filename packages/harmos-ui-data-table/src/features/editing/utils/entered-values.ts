import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";

/** Whether a value is the source of a formula. No parser may change it. */
function isFormula(
  table: Table,
  column: ColumnState,
  value: unknown,
): value is string {
  return (
    column.allowFormulas === true &&
    table.store.getProps().disableFormulas !== true &&
    typeof value === "string" &&
    value.startsWith("=")
  );
}

function isPlainNumber({ type, valueParser }: ColumnState) {
  return type === "number" && valueParser == null;
}

/**
 * Turns what a person typed into the value of the draft. A number that is not complete yet, for
 * example `-`, stays a text, so the editor does not lose it.
 */
export function parseEnteredValue(
  table: Table,
  column: ColumnState,
  row: object,
  value: unknown,
): unknown {
  if (isFormula(table, column, value)) return value;
  if (column.valueParser != null) return column.valueParser(value, row, column);
  if (!isPlainNumber(column) || typeof value !== "string") return value;
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isNaN(number) ? value : number;
}

/**
 * Whether a draft is a text that its number column cannot read, for example `1,5`. An empty text is
 * null already, because `parseEnteredValue` reads it as an empty cell.
 */
export function isUnfitNumber(
  table: Table,
  column: ColumnState,
  value: unknown,
): boolean {
  if (!isPlainNumber(column) || typeof value !== "string") return false;
  return !isFormula(table, column, value);
}

/**
 * Returns the value that the row stores. A formula gets its stored form. A text in a number column
 * becomes null, which only `getRowWithUpdatedValues` sees, because no save takes such a text.
 */
export function getValueToSave(
  table: Table,
  id: RowId,
  column: ColumnState,
  value: unknown,
): unknown {
  if (isFormula(table, column, value)) {
    return table.api.toStoredFormula(value, { id, field: column.field });
  }
  return isUnfitNumber(table, column, value) ? null : value;
}

const TEXT_TYPES = new Set(["string", "longText", "custom"]);

/**
 * Returns the draft that a typed character starts with. Undefined keeps the value of the cell, for
 * example in a date column, whose editor cannot show one character.
 */
export function getTypedValue(
  column: ColumnState,
  key: string,
): string | undefined {
  if (TEXT_TYPES.has(column.type)) return key;
  if (key === "=" && column.allowFormulas === true) return key;
  return column.type === "number" && /[\d.+-]/.test(key) ? key : undefined;
}

/** Returns the draft of a cell that a person clears. */
export function getClearedValue({ type }: ColumnState): unknown {
  if (type === "multiSelect") return [];
  return TEXT_TYPES.has(type) ? "" : null;
}
