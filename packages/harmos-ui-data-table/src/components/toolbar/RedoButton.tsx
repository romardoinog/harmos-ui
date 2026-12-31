import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { useTable, useTableValue } from "../../core/table-context";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

import { RedoIcon } from "./icons";

/** The button that repeats the change that a person took back. */
export default function RedoButton({
  onClick,
  disabled = false,
  children,
  ...props
}: ButtonProps) {
  const { api } = useTable();
  const { redo } = useLabels();
  const canRedo = useTableValue((table) => table.api.history.canRedo());
  return (
    <ToolbarButton
      startIcon={<RedoIcon />}
      {...getTriggerContent(children, redo)}
      {...props}
      disabled={disabled || !canRedo}
      onClick={(event) => {
        onClick?.(event);
        void api.history.redo();
      }}
    />
  );
}
