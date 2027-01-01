import {
  type BinaryOperator,
  type FormulaNode,
  type LocatedCall,
  type LocatedReference,
  type ParsedFormula,
} from "../nodes";
import { type FormulaError } from "../types";
import createTokenReader, { type TokenReader } from "./create-token-reader";
import FormulaSyntaxError from "./formula-syntax-error";
import { createFormulaError } from "./formula-values";
import parseReference from "./parse-reference";
import RESERVED_NAMES from "./reserved-names";
import tokenizeFormula from "./tokenize-formula";

/** A deeper formula could overflow the stack. A spreadsheet stops at 64 levels. */
const MAX_DEPTH = 256;

/** How tight an operator binds. All of them group from the left, also `^`. */
const LEVELS = {
  "=": 1,
  "<>": 1,
  "<": 1,
  "<=": 1,
  ">": 1,
  ">=": 1,
  "&": 2,
  "+": 3,
  "-": 3,
  "*": 4,
  "/": 4,
  "^": 5,
} as const satisfies Record<BinaryOperator, number>;

interface ParserState {
  reader: TokenReader;
  depth: number;
  references: Array<LocatedReference>;
  calls: Array<LocatedCall>;
}

function parsePlainReference({ reader, references }: ParserState): FormulaNode {
  const { start } = reader.peek();
  const reference = parseReference(reader);
  const end = reader.getLastEnd();
  const outer = { start, end };
  references.push({ reference, isFormatted: false, start, end, outer });
  return { kind: "reference", reference, isFormatted: false };
}

/** Reads the `#REF!` that a fill writes for a cell outside of the table. */
function parseMissingReference(reader: TokenReader): FormulaNode {
  reader.take();
  const value = createFormulaError("#REF!", "The formula lost a reference.", {
    name: "lostReference",
  });
  return { kind: "literal", value };
}

function parseFormatted({ reader, references }: ParserState): FormulaNode {
  const outerStart = reader.peek().start;
  reader.skipCall("FORMATTED");
  if (reader.peek().kind === "missingReference") {
    const node = parseMissingReference(reader);
    reader.skip(")");
    return node;
  }
  const { start } = reader.peek();
  const reference = parseReference(reader);
  const end = reader.getLastEnd();
  if (reference.kind === "range" || reference.kind === "column") {
    throw new FormulaSyntaxError("FORMATTED needs a reference to one cell.", {
      name: "formattedNeedsCell",
    });
  }
  reader.skip(")");
  const outer = { start: outerStart, end: reader.getLastEnd() };
  references.push({ reference, isFormatted: true, start, end, outer });
  return { kind: "reference", reference, isFormatted: true };
}

function parseCall(state: ParserState, text: string): FormulaNode {
  const { reader, calls } = state;
  const { start, end } = reader.take();
  const functionName = text.toUpperCase();
  const args: Array<FormulaNode> = [];
  reader.skip("(");
  while (!reader.isAt(")")) {
    if (args.length > 0) reader.skip(",");
    args.push(parseExpression(state, 1));
  }
  reader.skip(")");
  const argsEnd = reader.getLastEnd() - 1;
  calls.push({ functionName, argCount: args.length, start, end, argsEnd });
  return { kind: "call", functionName, args };
}

function parseWord(state: ParserState, text: string): FormulaNode {
  const { reader } = state;
  const word = text.toUpperCase();
  if (reader.isAtCall()) {
    if (word === "FORMATTED") return parseFormatted(state);
    if (!RESERVED_NAMES.has(word)) return parseCall(state, text);
  } else if (word === "TRUE" || word === "FALSE") {
    reader.take();
    return { kind: "literal", value: word === "TRUE" };
  }
  return parsePlainReference(state);
}

function parseValue(state: ParserState): FormulaNode {
  const { reader } = state;
  const token = reader.peek();
  switch (token.kind) {
    case "number":
    case "string":
      reader.take();
      return { kind: "literal", value: token.value };
    case "missingReference":
      return parseMissingReference(reader);
    case "address":
    case "column":
      return parsePlainReference(state);
    case "word":
      return parseWord(state, token.text);
    default: {
      reader.skip("(");
      const node = parseExpression(state, 1);
      reader.skip(")");
      return node;
    }
  }
}

/** A sign in front of a value binds tighter than `^`, so `-2^2` is 4. */
function parseUnary(state: ParserState): FormulaNode {
  state.depth++;
  if (state.depth > MAX_DEPTH) {
    throw new FormulaSyntaxError("The formula has too many levels.", {
      name: "tooManyLevels",
    });
  }
  const token = state.reader.peek();
  let node: FormulaNode;
  if (
    token.kind === "operator" &&
    (token.operator === "-" || token.operator === "+")
  ) {
    state.reader.take();
    const { operator } = token;
    node = { kind: "unary", operator, operand: parseUnary(state) };
  } else {
    node = parseValue(state);
  }
  state.depth--;
  return node;
}

/** Parses values that operators of at least this level join. */
function parseExpression(state: ParserState, minLevel: number): FormulaNode {
  let left = parseUnary(state);
  for (;;) {
    const token = state.reader.peek();
    if (token.kind !== "operator") return left;
    const { operator } = token;
    if (LEVELS[operator] < minLevel) return left;
    state.reader.take();
    const right = parseExpression(state, LEVELS[operator] + 1);
    left = { kind: "binary", operator, left, right };
  }
}

/**
 * Parses the text of a formula, with its `=`. A mistake returns the `#ERROR!` that the cell shows.
 * With `isA1`, the text can say `B2`.
 */
export default function parseFormula(
  source: string,
  isA1: boolean,
): ParsedFormula | FormulaError {
  try {
    if (!source.startsWith("=")) {
      throw new FormulaSyntaxError("A formula starts with =.", {
        name: "noEqualsSign",
      });
    }
    const reader = createTokenReader(tokenizeFormula(source, isA1));
    const state: ParserState = { reader, depth: 0, references: [], calls: [] };
    const root = parseExpression(state, 1);
    if (reader.peek().kind !== "end") reader.fail();
    const { references, calls } = state;
    return { kind: "formula", root, references, calls };
  } catch (error) {
    if (!(error instanceof FormulaSyntaxError)) throw error;
    return createFormulaError("#ERROR!", error.message, error.reason);
  }
}
