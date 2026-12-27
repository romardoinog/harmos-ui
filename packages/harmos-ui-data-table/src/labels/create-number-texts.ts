/** A text per plural form of a language, with `#` for the number. */
type PluralForms = Readonly<
  Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
>;

/** Writes the numbers of one language. */
export interface NumberTexts {
  formatNumber: (value: number) => string;
  /** Puts a number into the form that the language uses for it. */
  formatCount: (count: number, forms: PluralForms) => string;
}

/**
 * Creates the texts with numbers for a file of `locales`. A form that is missing uses `other`.
 *
 * @example
 * const { formatCount } = createNumberTexts("de");
 * formatCount(1200, { one: "# Zeile", other: "# Zeilen" }); // → "1.200 Zeilen"
 */
export default function createNumberTexts(locale: string): NumberTexts {
  const numbers = new Intl.NumberFormat(locale);
  const rules = new Intl.PluralRules(locale);
  const formatNumber = (value: number) => numbers.format(value);
  return {
    formatNumber,
    formatCount(count, forms) {
      const form = forms[rules.select(count)] ?? forms.other;
      return form.replace("#", formatNumber(count));
    },
  };
}
