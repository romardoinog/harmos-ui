import { useEffect, useState } from "react";

import { useTable } from "../../core/table-context";
import {
  type CsvExportOptions,
  type ExcelExportOptions,
  type PrintExportOptions,
} from "../../features/exporting/types";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";

/** The exports. Each one can fail, because its code loads at the first use. */
export interface Exports {
  /** Whether the table creates an Excel file now, also for a call of the app. */
  isExportingExcel: boolean;
  exportCsv: (options?: CsvExportOptions) => Promise<void>;
  exportExcel: (options?: ExcelExportOptions) => Promise<void>;
  print: (options?: PrintExportOptions) => Promise<void>;
}

/** Runs the exports, and tells a screen reader if one of them failed. */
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
    exportCsv: (options) => run(() => api.exportDataAsCsv(options)),
    exportExcel: (options) => run(() => api.exportDataAsExcel(options)),
    print: (options) => run(() => api.exportDataAsPrint(options)),
  };
}
