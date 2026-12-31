import { type FeaturePart } from "../../core/feature";
import { type Table } from "../../core/table";
import waitForFormulas from "../formulas/utils/wait-for-formulas";
import { type ExportingApi } from "./types";
import downloadFile from "./utils/download-file";

/** Shows a spreadsheet which text encoding the file has. */
const BYTE_ORDER_MARK = "\uFEFF";

/**
 * Creates the CSV, the Excel and the print export. The code of each export loads at its first use,
 * because most visits export nothing.
 */
export default function createExporting(
  table: Table,
): FeaturePart<ExportingApi> {
  function reportExcelState(state: "pending" | "finished") {
    table.store.getProps().onExcelExportStateChange?.(state);
    table.events.publish("excelExportStateChange", state);
  }

  /** Loads the code of an export. It also waits for the formulas, so the export has their results. */
  async function loadExport<Loaded>(load: () => Promise<Loaded>) {
    const [loaded] = await Promise.all([load(), waitForFormulas(table)]);
    return loaded;
  }

  const getDataAsCsv: ExportingApi["getDataAsCsv"] = async (options = {}) => {
    const { default: createCsv } = await loadExport(
      () => import("./utils/create-csv"),
    );
    return createCsv(table, options);
  };

  const getDataAsExcel: ExportingApi["getDataAsExcel"] = async (
    options = {},
  ) => {
    reportExcelState("pending");
    try {
      const { default: createExcelFile } = await loadExport(
        () => import("./utils/create-excel-file"),
      );
      return await createExcelFile(table, options);
    } finally {
      reportExcelState("finished");
    }
  };

  return {
    api: {
      getDataAsCsv,
      async exportDataAsCsv(options = {}) {
        const { fileName, utf8WithBom } = options;
        const start = utf8WithBom === false ? "" : BYTE_ORDER_MARK;
        const text = `${start}${await getDataAsCsv(options)}`;
        const file = new Blob([text], { type: "text/csv;charset=utf-8" });
        downloadFile(file, { fileName, extension: "csv" });
      },
      async exportDataAsPrint(options = {}) {
        const { default: printTable } = await loadExport(
          () => import("./utils/print-table"),
        );
        return printTable(table, options);
      },
      getDataAsExcel,
      async exportDataAsExcel(options = {}) {
        const file = await getDataAsExcel(options);
        downloadFile(file, { fileName: options.fileName, extension: "xlsx" });
      },
    },
    selectors: {},
  };
}
