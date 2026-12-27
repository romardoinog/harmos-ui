import {
  type ColumnAddress,
  type FormulaReference,
  type ParsedFormula,
  type RangeEnd,
  type RowAddress,
  type TextSpan,
} from "../nodes";
import { toColumnLetters } from "./column-letters";
import { RESERVED_NAMES } from "./parse-reference";

const PLAIN_FIELD = /^[\p{L}_][\p{L}\p{N}_]*$/u;
const ADDRESS_LIKE = /^[A-Z]{1,3}\d+$/i;

/** Says if a field is one word, so a formula can write it without `FIELD(…)`. */
export function isIdentifier(field: string): boolean {
  return PLAIN_FIELD.test(field);
}

/** Says if a field has the form of a cell address, for example `q1`. */
export function isAddressLike(field: string): boolean {
  return ADDRESS_LIKE.test(field);
}

/** Says if a formula can write a field without `FIELD(…)`, also with the A1 notation. */
function isPlainField(field: string) {
  if (!isIdentifier(field) || isAddressLike(field)) return false;
  return !RESERVED_NAMES.has(field.toUpperCase());
}

function quote(text: string) {
  return `"${text.replaceAll('"', '""')}"`;
}

function printColumn(column: ColumnAddress) {
  if (column.by === "field") return `COLUMN(${quote(column.field)})`;
  return `COLUMN_POSITION(${column.position})`;
}

function printRow(row: RowAddress) {
  if (row.by !== "id") return `ROW_POSITION(${row.position})`;
  return `ROW(${typeof row.id === "string" ? quote(row.id) : row.id})`;
}

function printEnd(functionName: string, { by, value }: RangeEnd) {
  let text = String(value);
  if (by === "fixed") text = `FIXED(${value})`;
  else if (by === "anchor") text = `ANCHOR(${value})`;
  return `${functionName}(${text})`;
}

/**
 * Writes a reference in the form that a row stores. It names the row and the field, so a sort does
 * not change what the formula reads.
 *
 * @example
 * printReference({ kind: "field", field: "unit price" }) // → 'FIELD("unit price")'
 */
export function printReference(reference: FormulaReference): string {
  switch (reference.kind) {
    case "field": {
      const { field } = reference;
      return isPlainField(field) ? field : `FIELD(${quote(field)})`;
    }
    case "cell":
      return `REF(${printColumn(reference.column)},${printRow(reference.row)})`;
    case "column": {
      const { column } = reference;
      if (column.by === "field") return `COLUMN_VALUES(${quote(column.field)})`;
      const letters = toColumnLetters(column.position);
      return `${letters}:${letters}`;
    }
    case "range": {
      const ends = [
        printEnd("COLUMN_FROM", reference.columnFrom),
        printEnd("ROW_FROM", reference.rowFrom),
        printEnd("COLUMN_TO", reference.columnTo),
        printEnd("ROW_TO", reference.rowTo),
      ];
      return `RANGE_REF(${ends.join(",")})`;
    }
  }
}

/** Writes an address in the A1 form, for example `$B2`. */
export function printAddress(cell: {
  column: number;
  row: number;
  isColumnFixed: boolean;
  isRowFixed: boolean;
}): string {
  const column = `${cell.isColumnFixed ? "$" : ""}${toColumnLetters(cell.column)}`;
  return `${column}${cell.isRowFixed ? "$" : ""}${cell.row}`;
}

/** A part of a formula with its new text. */
export interface TextChange extends TextSpan {
  text: string;
}

/** Replaces parts of a formula and keeps the rest as it was typed. The parts are in order. */
export function replaceSpans(
  source: string,
  changes: ReadonlyArray<TextChange>,
): string {
  let text = "";
  let index = 0;
  for (const change of changes) {
    text += source.slice(index, change.start) + change.text;
    index = change.end;
  }
  return text + source.slice(index);
}

/** Replaces the references of a formula. Null keeps one as it was typed. */
export function replaceReferences(
  source: string,
  { references }: ParsedFormula,
  print: (reference: FormulaReference) => string | null,
): string {
  const changes: Array<TextChange> = [];
  for (const { reference, start, end } of references) {
    const text = print(reference);
    if (text != null) changes.push({ start, end, text });
  }
  return replaceSpans(source, changes);
}
