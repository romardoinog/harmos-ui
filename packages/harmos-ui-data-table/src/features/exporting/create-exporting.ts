import { type FeaturePart } from "../../core/feature";
import { type Table } from "../../core/table";
import { type ExportingApi } from "./types";
import createCsv from "./utils/create-csv";
import downloadFile from "./utils/download-file";
import printTable from "./utils/print-table";

/** Shows a spreadsheet which text encoding the file has. */
const BYTE_ORDER_MARK = "\uFEFF";

/** Creates the CSV, the Excel and the print export. */
export default function createExporting(
  table: Table,
): FeaturePart<ExportingApi> {
  function reportExcelState(state: "pending" | "finished") {
    table.store.getProps().onExcelExportStateChange?.(state);
    table.events.publish("excelExportStateChange", state);
  }

  const getDataAsExcel: ExportingApi["getDataAsExcel"] = async (
    options = {},
  ) => {
    reportExcelState("pending");
    try {
      // Loaded at the first export, because most visits need no Excel file.
      const { default: createExcelFile } = await import(
        "./utils/create-excel-file"
      );
      return createExcelFile(table, options);
    } finally {
      reportExcelState("finished");
    }
  };

  return {
    api: {
      getDataAsCsv: (options = {}) => createCsv(table, options),
      exportDataAsCsv(options = {}) {
        const { fileName, utf8WithBom } = options;
        const start = utf8WithBom === false ? "" : BYTE_ORDER_MARK;
        const text = `${start}${createCsv(table, options)}`;
        const file = new Blob([text], { type: "text/csv;charset=utf-8" });
        downloadFile(file, { fileName, extension: "csv" });
      },
      exportDataAsPrint: (options = {}) => printTable(table, options),
      getDataAsExcel,
      async exportDataAsExcel(options = {}) {
        const file = await getDataAsExcel(options);
        downloadFile(file, { fileName: options.fileName, extension: "xlsx" });
      },
    },
    selectors: {},
  };
}
