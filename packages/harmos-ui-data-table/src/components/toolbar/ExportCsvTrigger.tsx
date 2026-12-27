import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { type CsvExportOptions } from "../../features/exporting/types";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";
import useExports from "./use-exports";

import { DownloadIcon } from "./icons";

/** The props of `ExportCsvTrigger`. */
export interface ExportCsvTriggerProps extends ButtonProps {
  /** What the file contains. Default: the same as `exportDataAsCsv` without options. */
  options?: CsvExportOptions;
}

/** The button that downloads the rows as a CSV file. */
export default function ExportCsvTrigger({
  options,
  onClick,
  children,
  ...props
}: ExportCsvTriggerProps) {
  const { exportCsv } = useExports();
  const labels = useLabels();
  return (
    <ToolbarButton
      startIcon={<DownloadIcon />}
      {...getTriggerContent(children, labels.exportCsv)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        void exportCsv(options);
      }}
    />
  );
}
