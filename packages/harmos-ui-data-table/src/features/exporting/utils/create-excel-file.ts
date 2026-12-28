import { type Table } from "../../../core/table";
import { type ExcelExportOptions } from "../types";
import createExcelSheet from "./create-excel-sheet";
import createExcelStyles from "./create-excel-styles";
import createZip from "./create-zip";
import { escapeXml } from "./excel-xml";

const MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const PART_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

const CONTENT_TYPES = [
  `<Types xmlns="${PACKAGE}/content-types">`,
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
  '<Default Extension="xml" ContentType="application/xml"/>',
  `<Override PartName="/xl/workbook.xml" ContentType="${PART_TYPE}.sheet.main+xml"/>`,
  `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${PART_TYPE}.worksheet+xml"/>`,
  `<Override PartName="/xl/styles.xml" ContentType="${PART_TYPE}.styles+xml"/>`,
  "</Types>",
].join("");

const PACKAGE_LINKS = [
  `<Relationships xmlns="${PACKAGE}/relationships">`,
  `<Relationship Id="rId1" Type="${OFFICE}/relationships/officeDocument" Target="xl/workbook.xml"/>`,
  "</Relationships>",
].join("");

const WORKBOOK_LINKS = [
  `<Relationships xmlns="${PACKAGE}/relationships">`,
  `<Relationship Id="rId1" Type="${OFFICE}/relationships/worksheet" Target="worksheets/sheet1.xml"/>`,
  `<Relationship Id="rId2" Type="${OFFICE}/relationships/styles" Target="styles.xml"/>`,
  "</Relationships>",
].join("");

const MAX_SHEET_NAME_LENGTH = 31;
const DEFAULT_SHEET_NAME = "Sheet1";

/** Takes away what Excel does not accept in the name of a sheet. */
function toSheetName(sheetName = DEFAULT_SHEET_NAME) {
  const validName = sheetName
    .replace(/[[\]:*?/\\]/g, " ")
    .trim()
    .slice(0, MAX_SHEET_NAME_LENGTH)
    .replace(/^'+|'+$/g, "");
  return validName === "" ? DEFAULT_SHEET_NAME : validName;
}

function createWorkbook({ sheetName }: ExcelExportOptions) {
  return [
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
    ` xmlns:r="${OFFICE}/relationships">`,
    `<sheets><sheet name="${escapeXml(toSheetName(sheetName))}" sheetId="1" r:id="rId1"/></sheets>`,
    // Excel computes the formulas again when it opens the file.
    '<calcPr calcId="0" fullCalcOnLoad="1"/>',
    "</workbook>",
  ].join("");
}

/** The time of two frames. */
const DRAW_TIME_MS = 32;

/** Returns the table as an Excel file with one sheet. */
export default async function createExcelFile(
  table: Table,
  options: ExcelExportOptions,
): Promise<Blob> {
  // The work below blocks the page, so the page first draws that an export runs.
  await new Promise((resolve) => setTimeout(resolve, DRAW_TIME_MS));
  const styles = createExcelStyles();
  // The sheet adds its styles, so it comes before the file of the styles.
  const sheet = createExcelSheet(table, options, styles);
  const files = new Map<string, string>([
    ["[Content_Types].xml", CONTENT_TYPES],
    ["_rels/.rels", PACKAGE_LINKS],
    ["xl/workbook.xml", createWorkbook(options)],
    ["xl/_rels/workbook.xml.rels", WORKBOOK_LINKS],
    ["xl/styles.xml", styles.toXml()],
    ["xl/worksheets/sheet1.xml", sheet],
  ]);
  for (const [path, xml] of files) files.set(path, `${DECLARATION}${xml}`);
  return createZip(files, MIME_TYPE);
}
