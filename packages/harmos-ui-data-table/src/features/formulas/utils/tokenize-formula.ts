import {
  type BinaryOperator,
  type PositionAddress,
  type TextSpan,
} from "../nodes";
import { fromColumnLetters } from "./column-letters";
import FormulaSyntaxError from "./formula-syntax-error";

export type FormulaSign = "(" | ")" | "," | ":";

/** One word, sign or value of a formula. */
export type FormulaToken = TextSpan &
  (
    | { kind: "number"; value: number }
    | { kind: "string"; value: string }
    | { kind: "word"; text: string }
    | { kind: "operator"; operator: BinaryOperator }
    | { kind: "sign"; sign: FormulaSign }
    | { kind: "address"; column: PositionAddress; row: PositionAddress }
    | { kind: "column"; column: PositionAddress }
    | { kind: "missingReference" }
    | { kind: "end" }
  );

const SPACE = /\s+/y;
const NUMBER = /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const WORD = /[\p{L}_][\p{L}\p{N}_]*/uy;
const OPERATOR = /<=|>=|<>|[=<>+\-*/^&]/y;
const SIGN = /[(),]/y;
const MISSING_REFERENCE = /#REF!/iy;

// A name in front of a bracket is a function, for example `LOG10(`.
const ADDRESS = /(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\p{L}\p{N}_(])/iuy;
const WHOLE_COLUMN = /\$?([A-Z]{1,3}):\$?([A-Z]{1,3})(?![\p{L}\p{N}_$])/iuy;

function matchAt(pattern: RegExp, text: string, index: number) {
  pattern.lastIndex = index;
  return pattern.exec(text);
}

function readString(source: string, start: number): FormulaToken {
  let value = "";
  let index = start + 1;
  for (;;) {
    const quote = source.indexOf('"', index);
    if (quote < 0) {
      throw new FormulaSyntaxError("A text has no closing quote.", {
        name: "openQuote",
      });
    }
    value += source.slice(index, quote);
    if (source.charAt(quote + 1) !== '"') {
      return { kind: "string", value, start, end: quote + 1 };
    }
    value += '"';
    index = quote + 2;
  }
}

function toAddressPart(dollar: string | undefined, position: number) {
  return { by: dollar === "$" ? "position" : "relative", position } as const;
}

/** Reads `B2`, `$B$2` or `B:B`, which only the A1 notation knows. */
function readA1Token(source: string, start: number): FormulaToken | null {
  const whole = matchAt(WHOLE_COLUMN, source, start);
  if (whole != null) {
    const [text, from = "", to = ""] = whole;
    if (from.toUpperCase() !== to.toUpperCase()) {
      throw new FormulaSyntaxError(`${text} covers more than one column.`, {
        name: "manyColumns",
        text,
      });
    }
    return {
      kind: "column",
      column: toAddressPart("", fromColumnLetters(from)),
      start,
      end: start + text.length,
    };
  }
  const address = matchAt(ADDRESS, source, start);
  if (address == null) {
    return source.charAt(start) === ":"
      ? { kind: "sign", sign: ":", start, end: start + 1 }
      : null;
  }
  const [text, columnDollar, letters = "", rowDollar, digits] = address;
  return {
    kind: "address",
    column: toAddressPart(columnDollar, fromColumnLetters(letters)),
    row: toAddressPart(rowDollar, Number(digits)),
    start,
    end: start + text.length,
  };
}

function isSign(text: string): text is FormulaSign {
  return text === "(" || text === ")" || text === ",";
}

const OPERATORS: ReadonlySet<string> = new Set<BinaryOperator>([
  "=",
  "<>",
  "<",
  "<=",
  ">",
  ">=",
  "&",
  "+",
  "-",
  "*",
  "/",
  "^",
]);

function isOperator(text: string): text is BinaryOperator {
  return OPERATORS.has(text);
}

function readToken(source: string, start: number): FormulaToken {
  if (source.charAt(start) === '"') return readString(source, start);
  const number = matchAt(NUMBER, source, start)?.[0];
  if (number != null) {
    const end = start + number.length;
    return { kind: "number", value: Number(number), start, end };
  }
  const text = matchAt(WORD, source, start)?.[0];
  if (text != null) {
    return { kind: "word", text, start, end: start + text.length };
  }
  const sign = matchAt(SIGN, source, start)?.[0] ?? "";
  if (isSign(sign)) return { kind: "sign", sign, start, end: start + 1 };
  const operator = matchAt(OPERATOR, source, start)?.[0] ?? "";
  if (isOperator(operator)) {
    const end = start + operator.length;
    return { kind: "operator", operator, start, end };
  }
  const missing = matchAt(MISSING_REFERENCE, source, start)?.[0];
  if (missing != null) {
    return { kind: "missingReference", start, end: start + missing.length };
  }
  const character = source.charAt(start);
  throw new FormulaSyntaxError(`The formula does not know "${character}".`, {
    name: "unknownCharacter",
    character,
  });
}

/**
 * Splits the text of a formula into tokens. The places count in the whole text, with the `=` at
 * the start. Throws a `FormulaSyntaxError` for a sign that the language does not know.
 */
export default function tokenizeFormula(
  source: string,
  isA1: boolean,
): ReadonlyArray<FormulaToken> {
  const tokens: Array<FormulaToken> = [];
  let index = 1;
  for (;;) {
    index += matchAt(SPACE, source, index)?.[0].length ?? 0;
    if (index >= source.length) break;
    const a1Token = isA1 ? readA1Token(source, index) : null;
    const token = a1Token ?? readToken(source, index);
    tokens.push(token);
    index = token.end;
  }
  tokens.push({ kind: "end", start: source.length, end: source.length });
  return tokens;
}
