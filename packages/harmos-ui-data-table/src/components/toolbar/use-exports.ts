import { useEffect, useState } from "react";

import { useTable } from "../../core/table-context";
import {
  type ExcelExportOptions,
  type PrintExportOptions,
} from "../../features/exporting/types";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";

/** The exports that take time or can fail. */
export interface Exports {
  /** Whether the table creates an Excel file now, also for a call of the app. */
  isExportingExcel: boolean;
  exportExcel: (options?: ExcelExportOptions) => Promise<void>;
  print: (options?: PrintExportOptions) => Promise<void>;
}

/** Runs the Excel export and the print, and tells a screen reader if one of them failed. */
export default function useExports(): Exports {
  const { api, events } = useTable();
  const announce = useAnnounce();
  const { exportFailed } = useLabels();
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  useEffect(
    () =>
      events.subscribe("excelExportStateChange", (state) =>
        setIsExportingExcel(state === "pending"),
      ),
    [events],
  );

  async function run(task: () => Promise<void>) {
    try {
      await task();
    } catch (error) {
      console.error(error);
      announce(exportFailed);
    }
  }

  return {
    isExportingExcel,
    exportExcel: (options) => run(() => api.exportDataAsExcel(options)),
    print: (options) => run(() => api.exportDataAsPrint(options)),
  };
}
