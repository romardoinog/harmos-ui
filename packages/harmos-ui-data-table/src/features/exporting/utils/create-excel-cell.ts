import { type ColumnType } from "../../../types/column";
import { isFormulaError } from "../../formulas/utils/formula-values";
import toDateSerial from "../../formulas/utils/to-date-serial";
import { type ExcelCellStyle, type ExcelStyles } from "./create-excel-styles";
import { escapeXml, toCellTextXml } from "./excel-xml";
import { type ExportCell } from "./read-export-cell";
import startsLikeFormula from "./starts-like-formula";

const DATE_FORMAT = "yyyy-mm-dd";
const DATE_TIME_FORMAT = "yyyy-mm-dd hh:mm:ss";

/** The error codes that Excel knows too. Another code stands in the sheet as a text. */
const EXCEL_ERRORS: ReadonlySet<string> = new Set([
  "#NAME?",
  "#VALUE!",
  "#DIV/0!",
  "#REF!",
]);

/** Excel counts a day too many before March 1900, so an older date stays a text. */
const FIRST_SAFE_DAY = 61;

/** The value of a cell in the types of Excel. */
interface TypedValue {
  type: "n" | "b" | "e" | "text";
  content: string;
  numberFormat?: string;
}

function toTypedDate(date: Date, type: ColumnType, text: string): TypedValue {
  if (Number.isNaN(date.getTime())) return { type: "text", content: "" };
  const serial = toDateSerial(date);
  if (serial < FIRST_SAFE_DAY) return { type: "text", content: text };
  const isDay = type === "date" || (type !== "dateTime" && serial % 1 === 0);
  const numberFormat = isDay ? DATE_FORMAT : DATE_TIME_FORMAT;
  return { type: "n", content: String(serial), numberFormat };
}

/** What decides if the sheet holds the value of a cell or the text that the table shows. */
interface CellLook {
  type: ColumnType;
  hasFormatter: boolean;
}

/** Says if the sheet holds the label of an option or a formatted text instead of the value. */
export function isWrittenAsText({ type, hasFormatter }: CellLook): boolean {
  if (type === "singleSelect" || type === "multiSelect") return true;
  const isTyped =
    type === "number" ||
    type === "boolean" ||
    type === "date" ||
    type === "dateTime";
  // Only the formatter of a typed column is a look. Of another column, it is the content.
  return !isTyped && hasFormatter;
}

/** Chooses the type by the value. The labels of options and formatted texts stay texts. */
function toTypedValue(
  { value, text }: ExportCell,
  column: CellLook,
): TypedValue {
  if (isFormulaError(value)) {
    const isKnown = EXCEL_ERRORS.has(value.code);
    return { type: isKnown ? "e" : "text", content: value.code };
  }
  if (isWrittenAsText(column)) return { type: "text", content: text };
  if (typeof value === "number" && Number.isFinite(value)) {
    return { type: "n", content: String(value) };
  }
  if (typeof value === "boolean") {
    return { type: "b", content: value ? "1" : "0" };
  }
  if (value instanceof Date) return toTypedDate(value, column.type, text);
  return { type: "text", content: text };
}

/** Writes the cells of one sheet. */
export interface ExcelCellWriter {
  /** Writes a cell with its value. An empty cell without a style is an empty text. */
  writeValue: (
    address: string,
    cell: ExportCell,
    column: CellLook & { style: ExcelCellStyle },
  ) => string;
  /** Writes a formula with its last result, which Excel shows before it computes again. */
  writeFormula: (
    address: string,
    formula: string,
    cell: ExportCell,
    column: { type: ColumnType; style: ExcelCellStyle },
  ) => string;
  writeText: (address: string, text: string, style?: ExcelCellStyle) => string;
}

/** Creates the writer of the cells. `escapeFormulas` marks a text such as `=1+1` as plain. */
export default function createExcelCellWriter(
  styles: ExcelStyles,
  escapeFormulas: boolean,
): ExcelCellWriter {
  /** `ownFormat` is the format of the value itself, which the style of the column can replace. */
  function openTag(
    address: string,
    style: ExcelCellStyle,
    type: string,
    ownFormat?: string,
  ) {
    const numberFormat = style.numberFormat ?? ownFormat;
    const index = styles.getIndex({ ...style, numberFormat });
    const styleAttribute = index === 0 ? "" : ` s="${index}"`;
    const typeAttribute = type === "n" ? "" : ` t="${type}"`;
    return `<c r="${address}"${styleAttribute}${typeAttribute}>`;
  }

  function writeText(
    address: string,
    text: string,
    style: ExcelCellStyle = {},
  ) {
    if (text === "") {
      const index = styles.getIndex(style);
      return index === 0 ? "" : `<c r="${address}" s="${index}"/>`;
    }
    const isPlainText = escapeFormulas && startsLikeFormula(text);
    const tag = openTag(address, { ...style, isPlainText }, "inlineStr");
    return `${tag}${toCellTextXml(text)}</c>`;
  }

  return {
    writeText,
    writeValue(address, cell, { style, ...column }) {
      const { type, content, numberFormat } = toTypedValue(cell, column);
      if (type === "text") return writeText(address, content, style);
      const tag = openTag(address, style, type, numberFormat);
      return `${tag}<v>${escapeXml(content)}</v></c>`;
    },
    writeFormula(address, formula, cell, { type, style }) {
      const typed = toTypedValue(cell, { type, hasFormatter: false });
      const resultType = typed.type === "text" ? "str" : typed.type;
      return [
        openTag(address, style, resultType, typed.numberFormat),
        `<f>${escapeXml(formula)}</f><v>${escapeXml(typed.content)}</v></c>`,
      ].join("");
    },
  };
}
