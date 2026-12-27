import { type Table } from "../../core/table";
import {
  type FormulaReference,
  type TextSpan,
} from "../../features/formulas/nodes";
import { isFormulaError } from "../../features/formulas/utils/formula-values";
import {
  type FormulaArea,
  resolveArea,
  resolveCell,
} from "../../features/formulas/utils/resolve-reference";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import {
  type FormulaView,
  selectFormulaView,
} from "../../features/formulas/utils/select-formula-view";
import { type CellCoordinates } from "../../features/selection/types";
import findReferences from "./find-references";

/** A reference in the text that names shown cells. */
export interface FormulaTarget extends TextSpan {
  /** The class that sets `--reference-color`. The same cells have the same colour. */
  colorClass: string;
  area: FormulaArea;
}

const COLOR_CLASSES = [
  "[--reference-color:var(--color-accent)]",
  "[--reference-color:var(--color-pass)]",
  "[--reference-color:var(--color-review)]",
  "[--reference-color:color-mix(in_srgb,var(--color-accent)_50%,var(--color-stop))]",
  "[--reference-color:color-mix(in_srgb,var(--color-accent)_50%,var(--color-pass))]",
  "[--reference-color:color-mix(in_srgb,var(--color-review)_50%,var(--color-stop))]",
  "[--reference-color:color-mix(in_srgb,var(--color-accent)_50%,var(--color-ink))]",
  "[--reference-color:color-mix(in_srgb,var(--color-pass)_50%,var(--color-ink))]",
  "[--reference-color:color-mix(in_srgb,var(--color-review)_50%,var(--color-ink))]",
  "[--reference-color:var(--color-stop)]",
] as const;

/** Returns the shown cells of a reference. Null if one does not show, or for the cell itself. */
function findArea(
  reference: FormulaReference,
  view: FormulaView,
  cell: CellCoordinates | null,
): FormulaArea | null {
  if (reference.kind === "field") {
    const { field } = reference;
    const isOwn = field === cell?.field;
    if (isOwn || view.getColumnPosition(field) == null) return null;
    return { ids: cell == null ? [] : [cell.id], fields: [field] };
  }
  // A computed column reads only its own row.
  if (cell == null) return null;
  if (reference.kind !== "cell") {
    const area = resolveArea(reference, view, cell);
    if (isFormulaError(area)) return null;
    return area.ids.length > 0 && area.fields.length > 0 ? area : null;
  }
  const target = resolveCell(reference, view);
  if (isFormulaError(target)) return null;
  const { id, field } = target;
  if (id === cell.id && field === cell.field) return null;
  const isShown =
    view.getRowPosition(id) != null && view.getColumnPosition(field) != null;
  return isShown ? { ids: [id], fields: [field] } : null;
}

/**
 * Returns the references of a formula that show in the table, each with its colour. The cell is
 * null for the formula of a computed column, which belongs to every row.
 */
export default function getFormulaTargets(
  table: Table,
  text: string,
  cell: CellCoordinates | null,
): ReadonlyArray<FormulaTarget> {
  if (!text.startsWith("=") || !hasFormulaRows(table)) return [];
  const { isA1 } = selectFormulaDefinitions(table);
  const view = selectFormulaView(table);
  const colors = new Map<string, string>();
  const targets: Array<FormulaTarget> = [];
  for (const { reference, start, end } of findReferences(text, isA1)) {
    const area = findArea(reference, view, cell);
    if (area == null) continue;
    const { ids, fields } = area;
    const key = JSON.stringify([ids[0], ids.at(-1), fields[0], fields.at(-1)]);
    const index = colors.size % COLOR_CLASSES.length;
    const colorClass = colors.get(key) ?? COLOR_CLASSES[index] ?? "";
    colors.set(key, colorClass);
    targets.push({ start, end, area, colorClass });
  }
  return targets;
}
