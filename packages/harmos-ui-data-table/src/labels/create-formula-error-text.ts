import { type FormulaErrorReason } from "../features/formulas/types";

/** One text per built-in reason. `{field}` stands for the value `field` of the reason. */
type FormulaErrorTexts = Readonly<Record<FormulaErrorReason["name"], string>>;

/** The name of each type of a computed column, as `computedColumnTypes` of the language holds it. */
type TypeNames = Readonly<Record<string, string>>;

/**
 * Creates the `formulaErrorText` for a file of `locales`. A `message` without a reason is a text of
 * the app, so it stays as it is. The value `type` of a reason is an id of the code, so the text
 * shows its name from `typeNames`.
 *
 * @example
 * const formulaErrorText = createFormulaErrorText(germanTypes, germanTexts);
 * formulaErrorText("There is no column price.", { name: "noColumn", field: "price" }); // → "Es gibt keine Spalte price."
 */
export default function createFormulaErrorText(
  typeNames: TypeNames,
  texts: FormulaErrorTexts,
) {
  return (message: string, reason: FormulaErrorReason | null): string => {
    // A cell value of an app can look like a formula error, with a `reason` that has no text here.
    if (reason == null || !Object.hasOwn(texts, reason.name)) return message;
    let text = texts[reason.name];
    for (const [key, value] of Object.entries(reason)) {
      const isType = key === "type" && Object.hasOwn(typeNames, value);
      // A type without a name in the language stays as given.
      const shown = (isType ? typeNames[value] : null) ?? String(value);
      // A function keeps a `$` in the value, which a replacement string reads as a pattern.
      text = text.replaceAll(`{${key}}`, () => shown);
    }
    return text;
  };
}
