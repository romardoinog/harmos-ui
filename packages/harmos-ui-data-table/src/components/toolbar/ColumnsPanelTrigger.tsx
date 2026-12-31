import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import PanelTrigger from "./PanelTrigger";

import { ColumnsIcon } from "./icons";

/** The button that opens and closes the panel with the columns. */
export default function ColumnsPanelTrigger(props: ButtonProps) {
  return (
    <PanelTrigger startIcon={<ColumnsIcon />} {...props} panel="columns" />
  );
}
