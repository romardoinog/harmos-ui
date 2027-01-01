import { type Table } from "../../core/table";
import { type ReferenceNode } from "../../features/formulas/nodes";
import {
  type FormulaArgument,
  type FormulaError,
  type FormulaScalar,
} from "../../features/formulas/types";
import evaluateFormula from "../../features/formulas/utils/evaluate-formula";
import {
  createFormulaError,
  isFormulaError,
  toScalar,
} from "../../features/formulas/utils/formula-values";
import {
  resolveArea,
  resolveCell,
} from "../../features/formulas/utils/resolve-reference";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type CellCoordinates } from "../../features/selection/types";

/** A draft runs again with every key, so one that reads more cells has no preview. */
const MAX_CELLS = 10_000;

/** Stops the preview of a formula that reads too many cells. */
class TooManyCells extends Error {}

function readReference(
  table: Table,
  owner: CellCoordinates,
  { reference, isFormatted }: ReferenceNode,
): FormulaArgument {
  const { api } = table;
  const readCell = ({ id, field }: CellCoordinates) => {
    if (id === owner.id && field === owner.field) {
      return createFormulaError("#CYCLE!", "The formula reads its own cell.", {
        name: "ownCell",
      });
    }
    if (api.getColumn(field) == null) {
      return createFormulaError("#REF!", `There is no column ${field}.`, {
        name: "noColumn",
        field,
      });
    }
    if (api.getRow(id) == null) {
      return createFormulaError("#REF!", `There is no row ${id}.`, {
        name: "noRow",
        id,
      });
    }
    const value = toScalar(api.getCellValue(id, field));
    if (!isFormatted || isFormulaError(value)) return value;
    return api.getCellParams(id, field)?.formattedValue ?? null;
  };
  if (reference.kind === "field") {
    return readCell({ id: owner.id, field: reference.field });
  }
  const view = selectFormulaView(table);
  if (reference.kind === "cell") {
    const cell = resolveCell(reference, view);
    return isFormulaError(cell) ? cell : readCell(cell);
  }
  const area = resolveArea(reference, view, owner);
  if (isFormulaError(area)) return area;
  if (area.ids.length * area.fields.length > MAX_CELLS) {
    throw new TooManyCells();
  }
  const values: Array<FormulaScalar | FormulaError> = [];
  for (const id of area.ids) {
    for (const field of area.fields) values.push(readCell({ id, field }));
  }
  return { kind: "range", values };
}

/**
 * Computes a formula that no cell has yet, with the values that the table shows now. Undefined
 * means that there is no result to show, because the formula reads too much.
 */
export default function previewFormula(
  table: Table,
  text: string,
  owner: CellCoordinates,
): FormulaScalar | FormulaError | undefined {
  if (!hasFormulaRows(table)) return undefined;
  const { functions, parse } = selectFormulaDefinitions(table);
  const parsed = parse(text);
  if (isFormulaError(parsed)) return parsed;
  try {
    return evaluateFormula(parsed.root, {
      functions,
      currentCell: owner,
      readReference: (node) => readReference(table, owner, node),
    });
  } catch (error) {
    if (error instanceof TooManyCells) return undefined;
    throw error;
  }
}
