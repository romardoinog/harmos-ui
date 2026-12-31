import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { useTable, useTableValue } from "../../core/table-context";
import { type PanelName } from "../../types/state";
import { DROPDOWN_TRIGGER_ATTRIBUTE } from "../panels/Dropdown";
import isPanelDisabled from "../panels/is-panel-disabled";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

/**
 * The button behind the three panel triggers. A second click closes the panel again. It draws
 * nothing if the app took the panel away.
 */
export default function PanelTrigger({
  panel,
  onClick,
  children,
  ...props
}: ButtonProps & { panel: PanelName }) {
  const { api } = useTable();
  const labels = useLabels();
  const isOpen = useTableValue(
    ({ store }) => store.getState().openPanel === panel,
  );
  const isDisabled = useTableValue((table) => isPanelDisabled(table, panel));
  if (isDisabled) return null;
  return (
    <ToolbarButton
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      {...{ [DROPDOWN_TRIGGER_ATTRIBUTE]: panel }}
      {...getTriggerContent(children, labels[panel])}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (isOpen) api.hidePanel();
        else api.showPanel(panel);
      }}
    />
  );
}
