import { type Table } from "../../core/table";
import { type ComputedColumn } from "../../features/computed-columns/types";
import {
  isAddressLike,
  isIdentifier,
} from "../../features/formulas/utils/formula-text";
import { isFormulaError } from "../../features/formulas/utils/formula-values";
import { RESERVED_NAMES } from "../../features/formulas/utils/parse-reference";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type RowId } from "../../features/rows/types";
import previewFormula from "./preview-formula";

/** What a person has typed into the editor of a computed column. */
export interface ColumnDraft {
  /** The column at the start of the edit. Null for a new one. */
  saved: ComputedColumn | null;
  title: string;
  formula: string;
  description: string;
  numberFormat: ComputedColumn["numberFormat"];
  /** Null follows the result of the formula, until the person picks a type. */
  type: ComputedColumn["type"] | null;
}

/** The unsaved texts by the field of their column. Null holds the ones of a new column. */
export type ColumnDrafts = Map<string | null, ColumnDraft>;

/** The first rows can be empty, and an empty result has no type. */
const MAX_TYPE_ROWS = 10;

/**
 * Returns a free field for a title, which another formula can use without quotes.
 *
 * @example
 * createFieldName(table, "Unit price") // → "unit_price"
 */
export function createFieldName({ api, store }: Table, title: string): string {
  let name = title
    .trim()
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, "_")
    .replaceAll(/^_+|_+$/g, "");
  if (!isIdentifier(name)) name = `column_${name}`;
  if (isAddressLike(name) || RESERVED_NAMES.has(name.toUpperCase())) {
    name = `${name}_column`;
  }
  const taken = new Set<string>();
  for (const { field } of store.getProps().columns) taken.add(field);
  for (const { field } of api.getComputedColumns()) taken.add(field);
  let field = name;
  for (let count = 2; taken.has(field); count++) field = `${name}_${count}`;
  return field;
}

/**
 * Returns the unsaved texts of a column, or else its saved ones. Unsaved texts of an older version
 * of the column do not count, because they would overwrite the newer one.
 */
export function getDraft(
  drafts: ColumnDrafts,
  saved: ComputedColumn | null,
): ColumnDraft {
  const draft = drafts.get(saved?.field ?? null);
  // An app can create its columns again on each render, so the objects can be copies.
  if (draft != null && JSON.stringify(draft.saved) === JSON.stringify(saved)) {
    return draft;
  }
  return {
    saved,
    title: saved?.headerName ?? "",
    formula: saved?.formula ?? "",
    description: saved?.description ?? "",
    numberFormat: saved?.numberFormat,
    type: saved?.type ?? null,
  };
}

/** Whether the browser can format a number with these options. It throws for the others. */
export function isNumberFormat(options: Intl.NumberFormatOptions): boolean {
  try {
    new Intl.NumberFormat(undefined, options);
    return true;
  } catch {
    return false;
  }
}

/** Returns the first row that shows, whose result stands below the formula. */
export function getPreviewRowId(table: Table): RowId | null {
  if (!hasFormulaRows(table)) return null;
  return selectFormulaView(table).sortedIds[0] ?? null;
}

/** Returns the column type that fits the result of a formula. Null while there is no result. */
export function getResultType(
  table: Table,
  formula: string,
  field: string,
): ComputedColumn["type"] | null {
  if (!hasFormulaRows(table)) return null;
  const ids = selectFormulaView(table).sortedIds.slice(0, MAX_TYPE_ROWS);
  for (const id of ids) {
    const result = previewFormula(table, formula, { id, field });
    if (result == null || isFormulaError(result)) continue;
    if (result instanceof Date) {
      const hasTime = result.getHours() !== 0 || result.getMinutes() !== 0;
      return hasTime ? "dateTime" : "date";
    }
    if (typeof result === "number") return "number";
    return typeof result === "boolean" ? "boolean" : "string";
  }
  return null;
}
