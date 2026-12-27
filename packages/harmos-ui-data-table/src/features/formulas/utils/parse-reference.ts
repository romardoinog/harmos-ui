import {
  type ColumnAddress,
  type FormulaReference,
  type PositionAddress,
  type RangeEnd,
  type RowAddress,
} from "../nodes";
import { type TokenReader } from "./create-token-reader";

/** The names that belong to the language, so no function can have one of them. */
export const RESERVED_NAMES: ReadonlySet<string> = new Set([
  "REF",
  "COLUMN",
  "ROW",
  "COLUMN_POSITION",
  "ROW_POSITION",
  "FIELD",
  "RANGE_REF",
  "COLUMN_FROM",
  "ROW_FROM",
  "COLUMN_TO",
  "ROW_TO",
  "FIXED",
  "ANCHOR",
  "COLUMN_VALUES",
  "FORMATTED",
  "TRUE",
  "FALSE",
]);

function peekWord(reader: TokenReader) {
  const token = reader.peek();
  return token.kind === "word" ? token.text.toUpperCase() : "";
}

function parseColumnAddress(reader: TokenReader): ColumnAddress {
  let address: ColumnAddress;
  if (peekWord(reader) === "COLUMN_POSITION") {
    reader.skipCall("COLUMN_POSITION");
    address = { by: "position", position: reader.takeInteger() };
  } else {
    reader.skipCall("COLUMN");
    address = { by: "field", field: reader.takeString() };
  }
  reader.skip(")");
  return address;
}

function parseRowAddress(reader: TokenReader): RowAddress {
  let address: RowAddress;
  if (peekWord(reader) === "ROW_POSITION") {
    reader.skipCall("ROW_POSITION");
    address = { by: "position", position: reader.takeInteger() };
  } else {
    reader.skipCall("ROW");
    const isText = reader.peek().kind === "string";
    const id = isText ? reader.takeString() : reader.takeInteger();
    address = { by: "id", id };
  }
  reader.skip(")");
  return address;
}

function parseRangeEnd(reader: TokenReader, functionName: string): RangeEnd {
  reader.skipCall(functionName);
  const word = peekWord(reader);
  let end: RangeEnd;
  if (word === "FIXED" || word === "ANCHOR") {
    reader.skipCall(word);
    const by = word === "FIXED" ? "fixed" : "anchor";
    end = { by, value: reader.takeInteger() };
    reader.skip(")");
  } else {
    end = { by: "position", value: reader.takeInteger() };
  }
  reader.skip(")");
  return end;
}

function parseCell(reader: TokenReader): FormulaReference {
  const column = parseColumnAddress(reader);
  reader.skip(",");
  return { kind: "cell", column, row: parseRowAddress(reader) };
}

function parseRange(reader: TokenReader): FormulaReference {
  const columnFrom = parseRangeEnd(reader, "COLUMN_FROM");
  reader.skip(",");
  const rowFrom = parseRangeEnd(reader, "ROW_FROM");
  reader.skip(",");
  const columnTo = parseRangeEnd(reader, "COLUMN_TO");
  reader.skip(",");
  const rowTo = parseRangeEnd(reader, "ROW_TO");
  return { kind: "range", columnFrom, rowFrom, columnTo, rowTo };
}

/** Reads the part between the brackets, by the name in front of them. */
const PARSERS: ReadonlyMap<string, (reader: TokenReader) => FormulaReference> =
  new Map([
    ["REF", parseCell],
    ["RANGE_REF", parseRange],
    ["FIELD", (reader) => ({ kind: "field", field: reader.takeString() })],
    [
      "COLUMN_VALUES",
      (reader) => ({
        kind: "column",
        column: { by: "field", field: reader.takeString() },
      }),
    ],
  ]);

/** An edge without a `$` moves with a fill, and one with a `$` stays. */
function toRangeEnd({ by, position }: PositionAddress): RangeEnd {
  return { by: by === "position" ? "fixed" : "relative", value: position };
}

/** Parses `B2`, `B2:C5` or `B:B`, which the tokenizer returns only for the A1 notation. */
function parseA1(reader: TokenReader): FormulaReference {
  const first = reader.peek();
  if (first.kind === "column") {
    reader.take();
    return { kind: "column", column: first.column };
  }
  if (first.kind !== "address") return reader.fail();
  reader.take();
  const { column, row } = first;
  if (!reader.isAt(":")) return { kind: "cell", column, row };
  reader.skip(":");
  const last = reader.peek();
  if (last.kind !== "address") return reader.fail();
  reader.take();
  return {
    kind: "range",
    columnFrom: toRangeEnd(column),
    rowFrom: toRangeEnd(row),
    columnTo: toRangeEnd(last.column),
    rowTo: toRangeEnd(last.row),
  };
}

/** Parses the reference at the current token, which must be there. */
export default function parseReference(reader: TokenReader): FormulaReference {
  const token = reader.peek();
  if (token.kind !== "word") return parseA1(reader);
  if (!reader.isAtCall()) {
    reader.take();
    return { kind: "field", field: token.text };
  }
  const functionName = token.text.toUpperCase();
  const parse = PARSERS.get(functionName);
  // A lone part, for example `ROW(1)`, has no meaning outside of a reference.
  if (parse == null) return reader.fail();
  reader.skipCall(functionName);
  const reference = parse(reader);
  reader.skip(")");
  return reference;
}
