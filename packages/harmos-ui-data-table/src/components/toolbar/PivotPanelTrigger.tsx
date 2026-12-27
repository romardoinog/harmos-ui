import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import PanelTrigger from "./PanelTrigger";

import { PivotIcon } from "./icons";

/** The button that opens and closes the panel with the pivot. */
export default function PivotPanelTrigger(props: ButtonProps) {
  return <PanelTrigger startIcon={<PivotIcon />} {...props} panel="pivot" />;
}
