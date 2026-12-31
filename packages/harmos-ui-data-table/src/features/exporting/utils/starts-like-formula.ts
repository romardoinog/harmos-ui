/** The full-width forms count too, because some spreadsheets read them as the plain ones. */
const FORMULA_START = /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/;

/** Says if a spreadsheet could run a text as a formula. */
export default function startsLikeFormula(text: string): boolean {
  return FORMULA_START.test(text);
}
