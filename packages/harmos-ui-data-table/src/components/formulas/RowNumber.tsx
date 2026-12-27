import { useTableValue } from "../../core/table-context";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type RowId } from "../../features/rows/types";
import RowNumberPlace from "../grid/RowNumberPlace";

/**
 * The number that names a row in `B2`, in its own place before the cells. The place stays empty for
 * a row that no formula can name. A screen reader has the number from `aria-rowindex` and the bar.
 */
export default function RowNumber({ id }: { id: RowId }) {
  const position = useTableValue((table) => {
    if (!selectFormulaDefinitions(table).isA1 || !hasFormulaRows(table)) {
      return null;
    }
    return selectFormulaView(table).getRowPosition(id);
  });
  return (
    <RowNumberPlace className="border-b bg-(--row-bg) group-data-last/row:border-b-0">
      {position}
    </RowNumberPlace>
  );
}
