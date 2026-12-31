import { useEffect, useState } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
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
  csvLabel: string;
  excelLabel: string;
  printLabel: string;
}

function hasDataSource({ store }: Table) {
  return store.getProps().dataSource != null;
}

/**
 * Runs the exports, and tells a screen reader if one of them failed. With a `dataSource`, the labels
 * name the loaded rows, because an export does not ask the server for the other rows.
 */
export default function useExports(): Exports {
  const { api, events } = useTable();
  const announce = useAnnounce();
  const labels = useLabels();
  const isServer = useTableValue(hasDataSource);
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
      announce(labels.exportFailed);
    }
  }

  return {
    isExportingExcel,
    exportCsv: (options) => run(() => api.exportDataAsCsv(options)),
    exportExcel: (options) => run(() => api.exportDataAsExcel(options)),
    print: (options) => run(() => api.exportDataAsPrint(options)),
    csvLabel: isServer ? labels.exportLoadedCsv : labels.exportCsv,
    excelLabel: isServer ? labels.exportLoadedExcel : labels.exportExcel,
    printLabel: isServer ? labels.exportLoadedPrint : labels.exportPrint,
  };
}
