import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { type ExcelExportOptions } from "../../features/exporting/types";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";
import useExports from "./use-exports";

import { DownloadIcon } from "./icons";

/** The props of `ExportExcelTrigger`. */
export interface ExportExcelTriggerProps extends ButtonProps {
  /** What the file contains. Default: the same as `exportDataAsExcel` without options. */
  options?: ExcelExportOptions;
}

/** The button that downloads the rows as an Excel file. */
export default function ExportExcelTrigger({
  options,
  onClick,
  children,
  ...props
}: ExportExcelTriggerProps) {
  const { isExportingExcel, exportExcel } = useExports();
  const labels = useLabels();
  return (
    <ToolbarButton
      startIcon={<DownloadIcon />}
      loading={isExportingExcel}
      {...getTriggerContent(children, labels.exportExcel)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        void exportExcel(options);
      }}
    />
  );
}
