import { type ButtonProps } from "@romardoinog/harmos-ui/Button";
import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";
import useExports from "./use-exports";

import { DownloadIcon } from "./icons";

/** Whether a file would have a column. The column with the names of a tree always counts. */
function canExport({ store }: Table) {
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
  const { api } = useTable();
  const { isExportingExcel, exportExcel, print } = useExports();
  const labels = useLabels();
  const isShown = useTableValue(canExport);
  if (!isShown) return null;
  return (
    <Menu
      trigger={
        <ToolbarButton
          startIcon={<DownloadIcon />}
          loading={isExportingExcel}
          {...getTriggerContent(children, labels.export)}
          {...props}
        />
      }
    >
      <MenuItem onClick={() => api.exportDataAsCsv()}>
        {labels.exportCsv}
      </MenuItem>
      <MenuItem onClick={() => void exportExcel()}>
        {labels.exportExcel}
      </MenuItem>
      <MenuItem onClick={() => void print()}>{labels.exportPrint}</MenuItem>
    </Menu>
  );
}
