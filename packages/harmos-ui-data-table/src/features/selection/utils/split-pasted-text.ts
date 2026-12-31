/** Reads a text in quotes. Null if the quotes never close. */
function readQuotedText(text: string, start: number) {
  let value = "";
  let index = start + 1;
  for (;;) {
    const quoteIndex = text.indexOf('"', index);
    if (quoteIndex === -1) return null;
    value += text.slice(index, quoteIndex);
    // Two quotes in a row stand for one quote in the text.
    if (text[quoteIndex + 1] !== '"') return { value, end: quoteIndex + 1 };
    value += '"';
    index = quoteIndex + 2;
  }
}

/** Returns where the cell ends: at the delimiter, at the end of the line or of the text. */
function findCellEnd(text: string, start: number, delimiter: string) {
  const ends = [text.indexOf(delimiter, start), text.indexOf("\n", start)];
  const found = ends.filter((index) => index !== -1);
  return found.length === 0 ? text.length : Math.min(...found);
}

/**
 * Splits a pasted text into rows and cells. A cell in quotes can hold the delimiter and line
 * breaks, as in a text from a spreadsheet.
 *
 * @example
 * splitPastedText("Ana\t30\nBen\t17\n", "\t") // → [["Ana", "30"], ["Ben", "17"]]
 */
export default function splitPastedText(
  pastedText: string,
  delimiter: string,
): ReadonlyArray<ReadonlyArray<string>> {
  // A spreadsheet ends the last row with a line break, which is no extra row.
  const text = pastedText.replaceAll(/\r\n?/g, "\n").replace(/\n$/, "");
  const rows: Array<ReadonlyArray<string>> = [];
  let cells: Array<string> = [];
  let index = 0;
  for (;;) {
    const quoted = text[index] === '"' ? readQuotedText(text, index) : null;
    let end = findCellEnd(text, index, delimiter);
    let value = text.slice(index, end);
    if (
      quoted != null &&
      findCellEnd(text, quoted.end, delimiter) === quoted.end
    ) {
      ({ value, end } = quoted);
    }
    cells.push(value);
    if (text.startsWith(delimiter, end)) {
      index = end + delimiter.length;
      continue;
    }
    rows.push(cells);
    if (end >= text.length) return rows;
    cells = [];
    index = end + 1;
  }
}
