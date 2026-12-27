import { type LocatedReference } from "../../features/formulas/nodes";
import FormulaSyntaxError from "../../features/formulas/utils/formula-syntax-error";
import { isFormulaError } from "../../features/formulas/utils/formula-values";
import parseFormula from "../../features/formulas/utils/parse-formula";
import { RESERVED_NAMES } from "../../features/formulas/utils/parse-reference";
import tokenizeFormula, {
  type FormulaToken,
} from "../../features/formulas/utils/tokenize-formula";

type FoundReference = Pick<LocatedReference, "reference" | "start" | "end">;

/** The calls that name a cell, and not the ones that stand only inside of them. */
const REFERENCE_CALLS: ReadonlySet<string> = new Set([
  "REF",
  "FIELD",
  "RANGE_REF",
  "COLUMN_VALUES",
]);

const isSign = (token: FormulaToken | undefined, sign: string) =>
  token?.kind === "sign" && token.sign === sign;

/** Splits a formula that a person still types. Null if its end is inside of a text. */
export function tokenizeDraft(
  text: string,
  isA1: boolean,
): ReadonlyArray<FormulaToken> | null {
  try {
    return tokenizeFormula(text, isA1);
  } catch (error) {
    if (error instanceof FormulaSyntaxError) return null;
    throw error;
  }
}

/** Returns the index of the token that closes a call, or -1 while it is open. */
function findCallEnd(tokens: ReadonlyArray<FormulaToken>, start: number) {
  let depth = 0;
  for (let i = start, len = tokens.length; i < len; i++) {
    if (isSign(tokens[i], "(")) depth++;
    else if (isSign(tokens[i], ")") && --depth === 0) return i;
  }
  return -1;
}

/** Returns the index of the last token of the reference that starts here, or -1 for no reference. */
function findReferenceEnd(tokens: ReadonlyArray<FormulaToken>, index: number) {
  const token = tokens[index];
  if (token?.kind === "column") return index;
  if (token?.kind === "address") {
    const isRange =
      isSign(tokens[index + 1], ":") && tokens[index + 2]?.kind === "address";
    return isRange ? index + 2 : index;
  }
  if (token?.kind !== "word") return -1;
  const word = token.text.toUpperCase();
  if (isSign(tokens[index + 1], "(")) {
    return REFERENCE_CALLS.has(word) ? findCallEnd(tokens, index + 1) : -1;
  }
  return RESERVED_NAMES.has(word) ? -1 : index;
}

/**
 * Finds the references of a formula, also of one that is not complete, for example `=SUM(price`.
 * `parseFormula` finds none in such a text.
 */
export default function findReferences(
  text: string,
  isA1: boolean,
): ReadonlyArray<FoundReference> {
  if (!text.startsWith("=")) return [];
  // With an open text at the end, the part before it still has its references.
  const tokens =
    tokenizeDraft(text, isA1) ??
    tokenizeDraft(text.slice(0, text.lastIndexOf('"')), isA1) ??
    [];
  const found: Array<FoundReference> = [];
  for (let i = 0; i < tokens.length; i++) {
    const last = findReferenceEnd(tokens, i);
    if (last === -1) continue;
    const start = tokens[i]?.start ?? 0;
    const end = tokens[last]?.end ?? start;
    const parsed = parseFormula(`=${text.slice(start, end)}`, isA1);
    const reference = isFormulaError(parsed)
      ? undefined
      : parsed.references[0]?.reference;
    if (reference !== undefined) found.push({ reference, start, end });
    i = last;
  }
  return found;
}
