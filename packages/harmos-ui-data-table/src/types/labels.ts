import { type EditingLabels } from "../labels/editing";
import { type HeaderLabels } from "../labels/header";
import { type PanelsLabels } from "../labels/panels";
import { type RowsLabels } from "../labels/rows";
import { type ShellLabels } from "../labels/shell";

/** The texts of a `DataTable`, to translate or change them. */
export interface DataTableLabels
  extends ShellLabels,
    HeaderLabels,
    RowsLabels,
    EditingLabels,
    PanelsLabels {}
