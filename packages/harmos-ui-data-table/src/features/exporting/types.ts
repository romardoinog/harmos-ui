import { type RowId } from "../rows/types";

/**
 * What an export contains. It holds the rows that the table has, also on another page and in a
 * closed group. With a `dataSource` or `paginationMode="server"`, the table has only the loaded rows.
 */
export interface ExportOptions {
  /** The name of the file, without its ending. Default: the title of the page. */
  fileName?: string;
  /**
   * Exactly these columns, in this order. It also exports a column with `disableExport`, but never
   * an `actions` column.
   */
  fields?: ReadonlyArray<string>;
  /** Also exports the hidden columns. It has no effect with `fields`. Default false. */
  allColumns?: boolean;
  /**
   * Without it, the selected rows, or every row after the filter and the sort. With a `dataSource`,
   * "every row" is every loaded row.
   */
  getRowsToExport?(): ReadonlyArray<RowId>;
}

/** The options of a CSV export. */
export interface CsvExportOptions extends ExportOptions {
  /** Stands between two cells. Default: a comma. */
  delimiter?: string;
  /**
   * Puts an apostrophe before a text that a spreadsheet could run as a formula, for example
   * `'=1+1`. A number such as `-5 kg` stays as it is. Default true.
   */
  escapeFormulas?: boolean;
  /** Adds a line with the column titles. Default true. */
  includeHeaders?: boolean;
  /** Adds the titles of the column groups. Default true. */
  includeColumnGroupsHeaders?: boolean;
  /** Starts the downloaded file with a mark, so Excel shows accents correctly. Default true. */
  utf8WithBom?: boolean;
}

/** The options of a print. */
export interface PrintExportOptions extends ExportOptions {
  /** Prints without the footer. Default false. */
  hideFooter?: boolean;
  /** Prints without the toolbar. Default false. */
  hideToolbar?: boolean;
  /** Prints a checkbox in front of each row, with a tick for a selected row. Default false. */
  includeCheckboxes?: boolean;
  /** Prints with the styles of the page. Default true. */
  copyStyles?: boolean;
  /** CSS for the print. It comes after the other styles, so it wins. */
  pageStyle?: string | (() => string);
  /** Classes for the `body` of the printed page. */
  bodyClassName?: string;
}

/** The look of an Excel column. */
export interface ExcelColumnStyle {
  /** An Excel format, for example `#,##0.00`. */
  numberFormat?: string;
  /** Default false. */
  isBold?: boolean;
  /** Default: Excel decides by the type of the value. */
  align?: "left" | "center" | "right";
  /** In characters. Default: the width of the column in the table. */
  width?: number;
}

/** One cell above or below the data of an Excel sheet. */
export type ExcelExtraCell = string | number | boolean | Date | null;

/** The options of an Excel export. */
export interface ExcelExportOptions extends ExportOptions {
  /**
   * The name of the sheet. Default `Sheet1`. The table replaces the characters that Excel forbids and
   * keeps 31 characters.
   */
  sheetName?: string;
  /**
   * With false, a formula cell keeps its formula, unless Excel would compute another result from the
   * sheet. The cell then holds the value. Default true.
   */
  escapeFormulas?: boolean;
  /** Adds a row with the column titles. Default true. */
  includeHeaders?: boolean;
  /** Adds the titles of the column groups. Default true. */
  includeColumnGroupsHeaders?: boolean;
  /** The look per field. */
  columnsStyles?: Readonly<Record<string, ExcelColumnStyle>>;
  /** Rows above the titles. */
  rowsBefore?: ReadonlyArray<ReadonlyArray<ExcelExtraCell>>;
  /** Rows below the data. */
  rowsAfter?: ReadonlyArray<ReadonlyArray<ExcelExtraCell>>;
}

/** The settings of a column about exports. */
export interface ExportingColumn {
  /**
   * Leaves the column out of every export. `fields` of an export wins over it. Default false. An
   * `actions` column is always left out.
   */
  disableExport?: boolean;
}

/** The props of a `DataTable` about exports. */
export interface ExportingProps {
  /**
   * Copies and exports to CSV the values and not the shown texts. An object sets it for each of the
   * two. Default false. It has no effect on Excel and on a print. In both cases, a text such as
   * `=1+1` gets the apostrophe of `escapeFormulas` and `onClipboardCopy`.
   */
  ignoreValueFormatterDuringExport?:
    | boolean
    | { clipboardExport?: boolean; csvExport?: boolean };
  /** Runs when the table starts to make an Excel file, and when it ends, also after a failure. */
  onExcelExportStateChange?(state: "pending" | "finished"): void;
}

/** The methods about exports. Each one returns a promise, because its code loads at the first use. */
export interface ExportingApi {
  /** Returns the CSV text, without the mark of `utf8WithBom`. */
  getDataAsCsv(options?: CsvExportOptions): Promise<string>;
  /** Downloads a CSV file. */
  exportDataAsCsv(options?: CsvExportOptions): Promise<void>;
  /** Opens the print dialog of the browser. It rejects if the browser does not open the page. */
  exportDataAsPrint(options?: PrintExportOptions): Promise<void>;
  /** Returns the Excel file, for example to send it to a server. */
  getDataAsExcel(options?: ExcelExportOptions): Promise<Blob>;
  /** Downloads an Excel file. */
  exportDataAsExcel(options?: ExcelExportOptions): Promise<void>;
}

/** The events about exports. */
export interface ExportingEvents {
  /** The table starts to make an Excel file, or it ended, also after a failure. */
  excelExportStateChange: "pending" | "finished";
}
