import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { DROPDOWN_TRIGGER_ATTRIBUTE } from "../panels/Dropdown";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

import { FormulaIcon } from "./icons";

/**
 * Whether a person can add a computed column. False with `disableComputedColumns`, with a data
 * source and in a pivot table, whose rows no formula reads.
 */
export function canAddComputedColumn(table: Table): boolean {
  const { disableComputedColumns } = table.store.getProps();
  return disableComputedColumns !== true && hasFormulaRows(table);
}

/**
 * The button that opens and closes the editor of a new computed column. It draws nothing if a person
 * can add none.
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
  const isAvailable = useTableValue(canAddComputedColumn);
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
