import { describe, expect, it } from "vitest";

import createNumberTexts from "../create-number-texts";

const FORMS = {
  zero: "zero #",
  one: "one #",
  two: "two #",
  few: "few #",
  many: "many #",
  other: "other #",
};

describe("createNumberTexts", () => {
  it("writes a number in the way of the language", () => {
    expect(createNumberTexts("de").formatNumber(1200)).toBe("1.200");
    expect(createNumberTexts("en-US").formatNumber(1200)).toBe("1,200");
  });

  it.each([
    { count: 1, text: "1 Zeile" },
    { count: 1200, text: "1.200 Zeilen" },
  ])("writes $count as '$text' in German", ({ count, text }) => {
    const { formatCount } = createNumberTexts("de");

    expect(formatCount(count, { one: "# Zeile", other: "# Zeilen" })).toBe(
      text,
    );
  });

  it.each([
    { count: 0, form: "zero" },
    { count: 1, form: "one" },
    { count: 2, form: "two" },
    { count: 5, form: "few" },
    { count: 11, form: "many" },
    { count: 100, form: "other" },
  ])("takes the form '$form' for $count in Arabic", ({ count, form }) => {
    const { formatCount, formatNumber } = createNumberTexts("ar");

    expect(formatCount(count, FORMS)).toBe(`${form} ${formatNumber(count)}`);
  });

  it("takes `other` for a form that is missing", () => {
    const { formatCount, formatNumber } = createNumberTexts("ar");

    expect(formatCount(2, { one: "one #", other: "other #" })).toBe(
      `other ${formatNumber(2)}`,
    );
  });

  it("returns a form without `#` as it is", () => {
    const { formatCount } = createNumberTexts("ar");

    expect(formatCount(2, { two: "a pair", other: "# rows" })).toBe("a pair");
  });
});
