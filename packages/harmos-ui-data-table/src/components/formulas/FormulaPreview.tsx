import { useTable, useTableValue } from "../../core/table-context";
import {
  type FormulaError,
  type FormulaScalar,
} from "../../features/formulas/types";
import { isFormulaError } from "../../features/formulas/utils/formula-values";
import { type CellCoordinates } from "../../features/selection/types";
import useLabels from "../shell/use-labels";
import previewFormula from "./preview-formula";

function printResult(
  result: FormulaScalar | FormulaError,
  { yes, no }: { yes: string; no: string },
  numberFormat: Intl.NumberFormatOptions | undefined,
) {
  if (result == null) return "—";
  if (isFormulaError(result)) return `${result.code} ${result.message}`;
  if (typeof result === "boolean") return result ? yes : no;
  if (typeof result === "number") {
    return result.toLocaleString(undefined, numberFormat);
  }
  return typeof result === "string" ? result : result.toLocaleString();
}

/** The result of a formula while a person types it. */
export default function FormulaPreview({
  text,
  cell,
  numberFormat,
}: {
  text: string;
  cell: CellCoordinates;
  /** How a number shows. */
  numberFormat?: Intl.NumberFormatOptions;
}) {
  const table = useTable();
  const labels = useLabels();
  // Another edit can change a cell that the formula reads.
  useTableValue(({ selectors }) => selectors.sourceRows());
  if (!text.startsWith("=") || text.trim() === "=") return null;
  const result = previewFormula(table, text, cell);
  if (result === undefined) return null;
  return (
    <p className="min-w-0 truncate text-xs text-muted">
      {labels.formulaResult}{" "}
      <span className="text-ink tabular-nums">
        {printResult(result, labels, numberFormat)}
      </span>
    </p>
  );
}
