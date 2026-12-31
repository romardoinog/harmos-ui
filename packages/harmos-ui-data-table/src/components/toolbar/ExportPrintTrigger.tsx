import { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { type PrintExportOptions } from "../../features/exporting/types";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";
import useExports from "./use-exports";

import { DownloadIcon } from "./icons";

/** The props of `ExportPrintTrigger`. */
export interface ExportPrintTriggerProps extends ButtonProps {
  /** What the print contains. Default: the same as `exportDataAsPrint` without options. */
  options?: PrintExportOptions;
}

/**
 * The button that opens the print dialog of the browser with the rows of every page. With a
 * `dataSource`, it prints only the loaded rows.
 */
export default function ExportPrintTrigger({
  options,
  onClick,
  children,
  ...props
}: ExportPrintTriggerProps) {
  const { print, printLabel } = useExports();
  return (
    <ToolbarButton
      startIcon={<DownloadIcon />}
      {...getTriggerContent(children, printLabel)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        void print(options);
      }}
    />
  );
}
