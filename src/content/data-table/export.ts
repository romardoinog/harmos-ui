import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "export",
  title: "Export",
  group: "Export",
  order: 1,
  summary:
    "A person can download the rows as a CSV or an Excel file, or print them. The export has the rows of every page, after the filter and the sort. With a `dataSource`, the export has only the loaded rows.",
  api: [
    "DataTable",
    "ExportMenu",
    "ExportCsvTrigger",
    "ExportExcelTrigger",
    "ExportPrintTrigger",
  ],
  props: [
    "showToolbar",
    "slots",
    "ignoreValueFormatterDuringExport",
    "onExcelExportStateChange",
    "apiRef",
  ],
  columnOptions: ["disableExport", "valueFormatter", "separator"],
  methods: [
    "exportDataAsCsv",
    "getDataAsCsv",
    "exportDataAsExcel",
    "getDataAsExcel",
    "exportDataAsPrint",
  ],
  types: [
    "ExportOptions",
    "CsvExportOptions",
    "ExcelExportOptions",
    "ExcelColumnStyle",
    "ExcelExtraCell",
    "PrintExportOptions",
  ],
  examples: [
    {
      file: "Menu",
      title: "The export menu",
      text: "`showToolbar` adds a menu with CSV, Excel and print. If a person selects rows, the export has only those rows. No export includes a column with `disableExport`.",
    },
    {
      file: "OwnToolbar",
      title: "Your own buttons",
      text: "Put the export buttons in a `Toolbar` that you pass in `slots`. `ToolbarButton` makes a button of your own, and `useDataTable` gives it the methods of the table. Here, it copies the text of `getDataAsCsv`.",
    },
    {
      file: "CsvOptions",
      title: "CSV options",
      text: "`options` sets the name of the file and the `delimiter` between the cells. The file starts with a mark that helps Excel to read letters such as ñ. If another program cannot read the mark, set `utf8WithBom` to `false`. With `ignoreValueFormatterDuringExport`, the file has 42000 and not ₱42,000.00. The file has an apostrophe before a text such as `=1+1`, so a spreadsheet does not run it as a formula. To remove the apostrophe, set `escapeFormulas` to `false`.",
    },
    {
      file: "ExcelOptions",
      title: "Excel options",
      text: "`columnsStyles` sets the width, the number format and the alignment of a column. `rowsBefore` and `rowsAfter` add lines around the table. In Excel, numbers and dates stay real numbers and dates. A cell with a formula holds its result. To keep the formula, set `escapeFormulas` to `false`. If Excel would compute another result, the cell still holds the result of the table.",
    },
    {
      file: "PrintOptions",
      title: "Print options",
      text: "`pageStyle` adds CSS for the paper, here A4 in landscape orientation. `includeCheckboxes` prints a box in front of each row, with a tick in the box of a selected row. `hideToolbar` and `hideFooter` remove the parts around the rows.",
    },
    {
      file: "FromCode",
      title: "Export from code",
      text: "`apiRef` gives you the export methods outside the table. `fields` selects the columns and their order. `getRowsToExport` returns the ids of the rows, here only the people who want news.",
    },
  ],
} satisfies DataTableDoc;
