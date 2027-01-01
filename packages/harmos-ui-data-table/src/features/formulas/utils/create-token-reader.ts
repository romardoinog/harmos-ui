import FormulaSyntaxError from "./formula-syntax-error";
import { type FormulaSign, type FormulaToken } from "./tokenize-formula";

/** Walks through the tokens of a formula. Each step that does not fit throws a syntax error. */
export interface TokenReader {
  peek: () => FormulaToken;
  /** Returns the current token and goes to the next one. */
  take: () => FormulaToken;
  /** Whether the current token is this sign. */
  isAt: (sign: FormulaSign) => boolean;
  /** Whether the token after the current one is an opening bracket. */
  isAtCall: () => boolean;
  /** Goes past the sign, which must be there. */
  skip: (sign: FormulaSign) => void;
  /** Goes past `name(`, which must be there. */
  skipCall: (functionName: string) => void;
  takeString: () => string;
  /** Takes a number, also a negative one, for example the id of a row. */
  takeNumber: () => number;
  /** Takes a whole number, also a negative one. */
  takeInteger: () => number;
  /** The end of the token before the current one. */
  getLastEnd: () => number;
  fail: () => never;
}

function isSign(token: FormulaToken | undefined, sign: FormulaSign) {
  return token?.kind === "sign" && token.sign === sign;
}

function failAt({ kind, start }: FormulaToken): never {
  if (kind === "end") {
    throw new FormulaSyntaxError("The formula is not complete.", {
      name: "incomplete",
    });
  }
  const position = start + 1;
  throw new FormulaSyntaxError(
    `The formula has a mistake at character ${position}.`,
    { name: "mistakeAt", position },
  );
}

/** Creates the reader that the parsers of a formula and of its references share. */
export default function createTokenReader(
  tokens: ReadonlyArray<FormulaToken>,
): TokenReader {
  let index = 0;

  function peek(): FormulaToken {
    const token = tokens[index];
    if (token == null) {
      throw new FormulaSyntaxError("The formula ends early.", {
        name: "endsEarly",
      });
    }
    return token;
  }

  const fail = () => failAt(peek());

  function take() {
    const token = peek();
    index++;
    return token;
  }

  function skip(sign: FormulaSign) {
    if (!isSign(tokens[index], sign)) fail();
    index++;
  }

  function takeNumber(isValid: (value: number) => boolean) {
    const first = peek();
    const isNegative = first.kind === "operator" && first.operator === "-";
    if (isNegative) index++;
    const token = peek();
    if (token.kind !== "number" || !isValid(token.value)) return fail();
    index++;
    return isNegative ? -token.value : token.value;
  }

  return {
    peek,
    take,
    skip,
    fail,
    isAt: (sign) => isSign(tokens[index], sign),
    isAtCall: () => isSign(tokens[index + 1], "("),
    skipCall(functionName) {
      const token = peek();
      const word = token.kind === "word" ? token.text.toUpperCase() : null;
      if (word !== functionName) fail();
      index++;
      skip("(");
    },
    takeString() {
      const token = peek();
      if (token.kind !== "string") return fail();
      index++;
      return token.value;
    },
    takeNumber: () => takeNumber(() => true),
    takeInteger: () => takeNumber(Number.isInteger),
    getLastEnd: () => tokens[index - 1]?.end ?? 0,
  };
}
