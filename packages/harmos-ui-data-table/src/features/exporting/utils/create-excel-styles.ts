import { type ExcelColumnStyle } from "../types";
import { escapeXml } from "./excel-xml";

/** Excel keeps the smaller ids for its own formats. */
const FIRST_FORMAT_ID = 164;

const MAIN_NAMESPACE =
  "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

/** The look of one cell. */
export interface ExcelCellStyle
  extends Pick<ExcelColumnStyle, "numberFormat" | "isBold" | "align"> {
  /** Keeps a text that starts with `=` a text when a person edits the cell. */
  isPlainText?: boolean;
}

/** Collects the styles of a sheet. A cell names its style by an index. */
export interface ExcelStyles {
  getIndex: (style: ExcelCellStyle) => number;
  toXml: () => string;
}

function createStylesXml(
  formatIds: ReadonlyMap<string, number>,
  styles: ReadonlyArray<string>,
) {
  const formats: Array<string> = [];
  for (const [code, id] of formatIds) {
    formats.push(`<numFmt numFmtId="${id}" formatCode="${escapeXml(code)}"/>`);
  }
  let formatList = "";
  if (formats.length > 0) {
    formatList = `<numFmts count="${formats.length}">${formats.join("")}</numFmts>`;
  }
  const font = '<sz val="11"/><name val="Calibri"/><family val="2"/>';
  return [
    `<styleSheet xmlns="${MAIN_NAMESPACE}">${formatList}`,
    `<fonts count="2"><font>${font}</font><font><b/>${font}</font></fonts>`,
    // Excel expects these two fills, also if no cell uses them.
    '<fills count="2"><fill><patternFill patternType="none"/></fill>',
    '<fill><patternFill patternType="gray125"/></fill></fills>',
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>',
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
    `<cellXfs count="${styles.length}">${styles.join("")}</cellXfs>`,
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
    "</styleSheet>",
  ].join("");
}

/** Creates the styles of one file. Equal styles share an index, and 0 is the plain one. */
export default function createExcelStyles(): ExcelStyles {
  const indexes = new Map<string, number>();
  const formatIds = new Map<string, number>();
  const styles: Array<string> = [];

  function getFormatId(numberFormat: string | undefined) {
    if (numberFormat == null || numberFormat === "") return 0;
    const known = formatIds.get(numberFormat);
    if (known != null) return known;
    const id = FIRST_FORMAT_ID + formatIds.size;
    formatIds.set(numberFormat, id);
    return id;
  }

  function getIndex({
    numberFormat,
    isBold,
    align,
    isPlainText,
  }: ExcelCellStyle) {
    const formatId = getFormatId(numberFormat);
    let attributes = `numFmtId="${formatId}" fontId="${isBold === true ? 1 : 0}" fillId="0" borderId="0" xfId="0"`;
    if (formatId > 0) attributes += ' applyNumberFormat="1"';
    if (isBold === true) attributes += ' applyFont="1"';
    if (isPlainText === true) attributes += ' quotePrefix="1"';
    let xml = `<xf ${attributes}/>`;
    if (align != null) {
      xml = `<xf ${attributes} applyAlignment="1"><alignment horizontal="${align}"/></xf>`;
    }
    const known = indexes.get(xml);
    if (known != null) return known;
    const index = styles.length;
    indexes.set(xml, index);
    styles.push(xml);
    return index;
  }

  getIndex({});
  return {
    getIndex,
    toXml: () => createStylesXml(formatIds, styles),
  };
}
