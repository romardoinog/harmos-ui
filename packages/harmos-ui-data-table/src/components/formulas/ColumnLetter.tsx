import { useTableValue } from "../../core/table-context";
import { toColumnLetters } from "../../features/formulas/utils/column-letters";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";

/** The letters in front of a title, which name its column in `B2`. They follow the shown order. */
export default function ColumnLetter({ field }: { field: string }) {
  const position = useTableValue((table) => {
    if (!selectFormulaDefinitions(table).isA1 || !hasFormulaRows(table)) {
      return null;
    }
    return selectFormulaView(table).getColumnPosition(field);
  });
  if (position == null) return null;
  return (
    <span className="shrink-0 font-mono text-[0.6875rem] font-normal text-muted">
      {toColumnLetters(position)}
    </span>
  );
}
