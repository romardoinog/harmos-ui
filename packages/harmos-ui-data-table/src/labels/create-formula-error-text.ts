import { type FormulaErrorReason } from "../features/formulas/types";

/** One text per built-in reason. `{field}` stands for the value `field` of the reason. */
type FormulaErrorTexts = Readonly<Record<FormulaErrorReason["name"], string>>;

/**
 * Creates the `formulaErrorText` for a file of `locales`. A `message` without a reason is a text of
 * the app, so it stays as it is.
 *
 * @example
 * const formulaErrorText = createFormulaErrorText(germanTexts);
 * formulaErrorText("There is no column price.", { name: "noColumn", field: "price" }); // → "Es gibt keine Spalte price."
 */
export default function createFormulaErrorText(texts: FormulaErrorTexts) {
  return (message: string, reason: FormulaErrorReason | null): string => {
    // A cell value of an app can look like a formula error, with a `reason` that has no text here.
    if (reason == null || !Object.hasOwn(texts, reason.name)) return message;
    let text = texts[reason.name];
    for (const [key, value] of Object.entries(reason)) {
      // A function keeps a `$` in the value, which a replacement string reads as a pattern.
      text = text.replaceAll(`{${key}}`, () => String(value));
    }
    return text;
  };
}
