import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import { type CellCoordinates } from "../types";
import parseDateText from "./parse-date-text";

/** The row that gets the value. */
export interface PasteRow {
  id: RowId;
  row: object;
  /** The first cell of the paste. Null for a new row, which is not part of the table yet. */
  origin: CellCoordinates | null;
}

/** The object keeps an empty value apart from a text that does not fit the column. */
interface ParsedValue {
  value: unknown;
}

/**
 * Returns the formula for a cell of the paste. With the A1 notation, `B2` counts from the first
 * cell, so it becomes `B3` one row below. Without it, a pasted formula names its cells itself.
 */
function moveFormula(
  { api, store }: Table,
  source: string,
  cell: CellCoordinates,
  origin: CellCoordinates | null,
) {
  if (origin == null || store.getProps().formulaA1Notation !== true) {
    return source;
  }
  return api.shiftFormula(api.toStoredFormula(source, origin), origin, cell);
}

function parseBoolean(text: string): ParsedValue | null {
  const word = text.toLowerCase();
  if (["true", "yes", "1"].includes(word)) return { value: true };
  return ["false", "no", "0"].includes(word) ? { value: false } : null;
}

/** Finds a choice by its label or by its value. */
function parseOption(
  { valueOptions = [], field }: ColumnState,
  { id, row }: PasteRow,
  text: string,
): ParsedValue | null {
  const options =
    typeof valueOptions === "function"
      ? valueOptions({ id, row, field })
      : valueOptions;
  let byValue: ParsedValue | null = null;
  for (const option of options) {
    const isObject = typeof option === "object";
    const value = isObject ? option.value : option;
    if (isObject && option.label === text) return { value };
    if (byValue == null && String(value) === text) byValue = { value };
  }
  return byValue;
}

function parseOptions(
  column: ColumnState,
  row: PasteRow,
  text: string,
): ParsedValue | null {
  const values: Array<unknown> = [];
  for (const part of text.split(column.separator ?? ",")) {
    const parsed = parseOption(column, row, part.trim());
    if (parsed == null) return null;
    values.push(parsed.value);
  }
  return { value: values };
}

/** Turns a text into a value of the column type. Null if the text does not fit. */
function parseByType(
  column: ColumnState,
  row: PasteRow,
  pastedText: string,
): ParsedValue | null {
  const { type } = column;
  if (type === "string" || type === "longText" || type === "custom") {
    return { value: pastedText };
  }
  const text = pastedText.trim();
  if (text === "") return { value: type === "multiSelect" ? [] : null };
  switch (type) {
    case "number": {
      const value = Number(text);
      return Number.isNaN(value) ? null : { value };
    }
    case "date":
    case "dateTime": {
      const value = parseDateText(text);
      return value == null ? null : { value };
    }
    case "boolean":
      return parseBoolean(text);
    case "singleSelect":
      return parseOption(column, row, text);
    case "multiSelect":
      return parseOptions(column, row, text);
    default:
      return null;
  }
}

/**
 * Returns the value that a cell takes from a pasted text. Null means that the text does not fit,
 * so the cell keeps its value.
 */
export default function parsePastedValue(
  table: Table,
  column: ColumnState,
  pasteRow: PasteRow,
  text: string,
): ParsedValue | null {
  const { id, row, origin } = pasteRow;
  const isFormula =
    column.allowFormulas === true &&
    table.store.getProps().disableFormulas !== true &&
    text.startsWith("=");
  if (isFormula) {
    const cell = { id, field: column.field };
    return { value: moveFormula(table, text, cell, origin) };
  }
  if (column.pastedValueParser != null) {
    const value = column.pastedValueParser(text, row);
    return value === undefined ? null : { value };
  }
  const parsed = parseByType(column, pasteRow, text);
  if (column.valueParser == null) return parsed;
  // The parser of the app can read a text that the type cannot, for example `12 kg`.
  const input = parsed == null ? text : parsed.value;
  return { value: column.valueParser(input, row, column) };
}
