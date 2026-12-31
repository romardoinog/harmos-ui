import { type Table } from "../../core/table";
import showsCards from "../../core/utils/shows-cards";
import { type CellCoordinates } from "../../features/selection/types";
import { type ColumnState, type ColumnType } from "../../types/column";

/** What stands in a cell in edit mode. `own` is the `renderEditCell` of the app. */
export type EditorKind =
  | "own"
  | "text"
  | "longText"
  | "date"
  | "option"
  | "options"
  | "checkbox"
  | "formula";

const KINDS: Readonly<Partial<Record<ColumnType, EditorKind>>> = {
  longText: "longText",
  date: "date",
  dateTime: "date",
  singleSelect: "option",
  multiSelect: "options",
  boolean: "checkbox",
};

const FLOATING_KINDS: ReadonlySet<EditorKind> = new Set([
  "longText",
  "options",
  "formula",
]);

/** Whether a column can hold a formula now. */
export function hasCellFormulas(table: Table, column: ColumnState): boolean {
  return (
    column.allowFormulas === true &&
    table.store.getProps().disableFormulas !== true
  );
}

/** Returns the editor for a draft. A formula has the same editor in a column of any type. */
export default function getEditorKind(
  table: Table,
  column: ColumnState,
  value: unknown,
): EditorKind {
  if (column.renderEditCell != null) return "own";
  const kind = KINDS[column.type] ?? "text";
  if (!hasCellFormulas(table, column)) return kind;
  // A field for text is a formula field from the start, so a typed `=` does not replace it.
  if (kind === "text" || kind === "longText") return "formula";
  const isFormula = typeof value === "string" && value.startsWith("=");
  return isFormula ? "formula" : kind;
}

/**
 * Whether the editor of a cell stands over its neighbours, so the cell must not cut it. In row mode
 * only the one with the focus does, because the others would cover each other.
 */
export function isEditorFloating(
  table: Table,
  { id, field }: CellCoordinates,
  value: unknown,
): boolean {
  const column = table.api.getColumn(field);
  if (column == null || showsCards(table)) return false;
  if (!FLOATING_KINDS.has(getEditorKind(table, column, value))) return false;
  if (table.store.getProps().editMode !== "row") return true;
  const { focused } = table.store.getState();
  return (
    focused?.kind === "cell" && focused.id === id && focused.field === field
  );
}
