import { type ButtonProps } from "@romardoinog/harmos-ui/Button";
import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";
import useExports from "./use-exports";

import { DownloadIcon } from "./icons";

/** Whether a file would have a column. The column with the names of a tree always counts. */
export function canExport({ store }: Table) {
  const { columns, treeData } = store.getProps();
  if (treeData === true) return true;
  return columns.some(
    ({ type, disableExport }) => type !== "actions" && disableExport !== true,
  );
}

/**
 * The button with a menu of every export. It takes the props of its button, and draws nothing if
 * no column can be exported.
 */
export default function ExportMenu({ children, ...props }: ButtonProps) {
  const exports = useExports();
  const labels = useLabels();
  const isShown = useTableValue(canExport);
  if (!isShown) return null;
  return (
    <Menu
      trigger={
        <ToolbarButton
          startIcon={<DownloadIcon />}
          loading={exports.isExportingExcel}
          {...getTriggerContent(children, labels.export)}
          {...props}
        />
      }
    >
      <MenuItem onClick={() => void exports.exportCsv()}>
        {exports.csvLabel}
      </MenuItem>
      <MenuItem onClick={() => void exports.exportExcel()}>
        {exports.excelLabel}
      </MenuItem>
      <MenuItem onClick={() => void exports.print()}>
        {exports.printLabel}
      </MenuItem>
    </Menu>
  );
}
