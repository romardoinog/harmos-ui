import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { useTable, useTableValue } from "../../core/table-context";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { DROPDOWN_TRIGGER_ATTRIBUTE } from "../panels/Dropdown";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

import { FormulaIcon } from "./icons";

/**
 * The button that opens and closes the editor of a new computed column. It draws nothing with
 * `disableComputedColumns`, with a data source and in a pivot table, whose rows no formula reads.
 */
export default function ComputedColumnsPanelTrigger({
  onClick,
  children,
  ...props
}: ButtonProps) {
  const { api } = useTable();
  const { addComputedColumn } = useLabels();
  const isOpen = useTableValue(
    ({ store }) => store.getState().computedColumnEditor != null,
  );
  const isAvailable = useTableValue(
    (table) =>
      table.store.getProps().disableComputedColumns !== true &&
      hasFormulaRows(table),
  );
  if (!isAvailable) return null;
  return (
    <ToolbarButton
      startIcon={<FormulaIcon />}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      {...{ [DROPDOWN_TRIGGER_ATTRIBUTE]: "computedColumn" }}
      {...getTriggerContent(children, addComputedColumn)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (isOpen) api.hideComputedColumnEditor();
        else api.showComputedColumnEditor();
      }}
    />
  );
}
