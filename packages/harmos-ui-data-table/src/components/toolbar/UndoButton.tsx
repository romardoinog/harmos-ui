import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { useTable, useTableValue } from "../../core/table-context";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

import { UndoIcon } from "./icons";

/** The button that takes back the last change. */
export default function UndoButton({
  onClick,
  disabled = false,
  children,
  ...props
}: ButtonProps) {
  const { api } = useTable();
  const { undo } = useLabels();
  const canUndo = useTableValue((table) => table.api.history.canUndo());
  return (
    <ToolbarButton
      startIcon={<UndoIcon />}
      {...getTriggerContent(children, undo)}
      {...props}
      disabled={disabled || !canUndo}
      onClick={(event) => {
        onClick?.(event);
        void api.history.undo();
      }}
    />
  );
}
