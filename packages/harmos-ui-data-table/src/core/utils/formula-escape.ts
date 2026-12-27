import startsLikeFormula from "../../features/exporting/utils/starts-like-formula";

/** The exponent of `-1.2E-5` and the slash of `-5 km/h`. */
const EXPONENT_OR_SLASH = /\p{N}[eE][+-](?=\p{N})|\p{L}\/(?=\p{L})/gu;

/** A formula needs a bracket, a second operator or another sign that is not in this list. */
const SIGNED_NUMBER = /^[+-][\p{L}\p{Sc}\p{N}\s.,%‰°’]*$/u;

/** An apostrophe would turn a number such as `-5 kg` into a text. */
function isSignedNumber(text: string, value: unknown) {
  if (typeof value !== "number" && typeof value !== "bigint") return false;
  // Two steps, because Safari needs a second for a long text if one expression does both.
  return SIGNED_NUMBER.test(text.replace(EXPONENT_OR_SLASH, ""));
}

/**
 * Puts an apostrophe before a text that a spreadsheet could run as a formula. `value` is the value
 * behind the text, because the label of a number can be a formula too.
 *
 * @example
 * escapeFormula("=1+1", 7) // → "'=1+1"
 * escapeFormula("-5 kg", -5) // → "-5 kg"
 */
export function escapeFormula(text: string, value: unknown): string {
  const isSafe = !startsLikeFormula(text) || isSignedNumber(text, value);
  return isSafe ? text : `'${text}`;
}

/** Whether a text has one or more apostrophes in front of the start of a formula. */
function isEscaped(text: string) {
  return text.startsWith("'") && startsLikeFormula(text.replace(/^'+/, ""));
}

/**
 * Adds an apostrophe to a copied text that already has one before a formula. A paste takes one away,
 * so the text would else lose its own.
 *
 * @example
 * escapeApostrophe("'=1+1") // → "''=1+1"
 * escapeApostrophe("=1+1") // → "=1+1"
 */
export function escapeApostrophe(text: string): string {
  return isEscaped(text) ? `'${text}` : text;
}

/** Takes away the one apostrophe that a copy added, so a paste gives the copied text. */
export function removeFormulaEscape(text: string): string {
  return isEscaped(text) ? text.slice(1) : text;
}
