import { describe, expect, it } from "vitest";

import { type FormulaErrorReason } from "../../features/formulas/types";
import arabic from "../arabic";
import filipino from "../filipino";
import french from "../french";
import german from "../german";
import japanese from "../japanese";
import spanish from "../spanish";

const LANGUAGES = [
  { language: "Arabic", labels: arabic },
  { language: "Filipino", labels: filipino },
  { language: "French", labels: french },
  { language: "German", labels: german },
  { language: "Japanese", labels: japanese },
  { language: "Spanish", labels: spanish },
];

/** One sample per reason. The type check fails if a reason name is missing. */
type Samples = {
  [Name in FormulaErrorReason["name"]]: {
    reason: Extract<FormulaErrorReason, { name: Name }>;
    /** The English text of the sample. */
    message: string;
    /** Each value and code name that a translation must hold as it is. */
    kept: ReadonlyArray<string>;
  };
};

const SAMPLES: Samples = {
  noCell: {
    reason: { name: "noCell" },
    message: "There is no cell at this position.",
    kept: [],
  },
  rangeOutside: {
    reason: { name: "rangeOutside" },
    message: "The range leaves the table.",
    kept: [],
  },
  noColumnAt: {
    reason: { name: "noColumnAt" },
    message: "There is no column at this position.",
    kept: [],
  },
  noColumn: {
    reason: { name: "noColumn", field: "price" },
    message: "There is no column price.",
    kept: ["price"],
  },
  noRow: {
    reason: { name: "noRow", id: 7 },
    message: "There is no row 7.",
    kept: ["7"],
  },
  ownCell: {
    reason: { name: "ownCell" },
    message: "The formula reads its own cell.",
    kept: [],
  },
  readsItself: {
    reason: { name: "readsItself" },
    message: "The formula reads itself.",
    kept: [],
  },
  otherRow: {
    reason: { name: "otherRow" },
    message: "The formula can only read its own row.",
    kept: [],
  },
  lostReference: {
    reason: { name: "lostReference" },
    message: "The formula lost a reference.",
    kept: [],
  },
  openQuote: {
    reason: { name: "openQuote" },
    message: "A text has no closing quote.",
    kept: [],
  },
  manyColumns: {
    reason: { name: "manyColumns", text: "B:C" },
    message: "B:C covers more than one column.",
    kept: ["B:C"],
  },
  unknownCharacter: {
    reason: { name: "unknownCharacter", character: "§" },
    message: 'The formula does not know "§".',
    kept: ["§"],
  },
  incomplete: {
    reason: { name: "incomplete" },
    message: "The formula is not complete.",
    kept: [],
  },
  mistakeAt: {
    reason: { name: "mistakeAt", position: 4 },
    message: "The formula has a mistake at character 4.",
    kept: ["4"],
  },
  endsEarly: {
    reason: { name: "endsEarly" },
    message: "The formula ends early.",
    kept: [],
  },
  formattedNeedsCell: {
    reason: { name: "formattedNeedsCell" },
    message: "FORMATTED needs a reference to one cell.",
    kept: ["FORMATTED"],
  },
  tooManyLevels: {
    reason: { name: "tooManyLevels" },
    message: "The formula has too many levels.",
    kept: [],
  },
  noEqualsSign: {
    reason: { name: "noEqualsSign" },
    message: "A formula starts with =.",
    kept: [],
  },
  noFunction: {
    reason: { name: "noFunction", functionName: "NOPE" },
    message: "There is no function NOPE.",
    kept: ["NOPE"],
  },
  wrongArgumentCount: {
    reason: { name: "wrongArgumentCount", functionName: "NOPE" },
    message: "NOPE has a wrong number of arguments.",
    kept: ["NOPE"],
  },
  noRangeArgument: {
    reason: { name: "noRangeArgument", functionName: "NOPE" },
    message: "NOPE does not take a range.",
    kept: ["NOPE"],
  },
  rangeAsValue: {
    reason: { name: "rangeAsValue" },
    message: "A range only fits in a function that takes one, for example SUM.",
    kept: ["SUM"],
  },
  notNumber: {
    reason: { name: "notNumber", value: "abc" },
    message: '"abc" is not a number.',
    kept: ["abc"],
  },
  notBoolean: {
    reason: { name: "notBoolean", value: "abc" },
    message: '"abc" is not TRUE or FALSE.',
    kept: ["abc", "TRUE", "FALSE"],
  },
  resultNotNumber: {
    reason: { name: "resultNotNumber" },
    message: "The result is not a number.",
    kept: [],
  },
  // A language may translate the name of the type, so `number` is not kept.
  resultNotType: {
    reason: { name: "resultNotType", type: "number" },
    message: "The result is not a number.",
    kept: [],
  },
  divideByZero: {
    reason: { name: "divideByZero" },
    message: "The formula divides by 0.",
    kept: [],
  },
  noNumbers: {
    reason: { name: "noNumbers" },
    message: "There is no number to average.",
    kept: [],
  },
  zeroNegativePower: {
    reason: { name: "zeroNegativePower" },
    message: "0 has no negative power.",
    kept: [],
  },
  negativeCount: {
    reason: { name: "negativeCount" },
    message: "The count is less than 0.",
    kept: [],
  },
  textTooLong: {
    reason: { name: "textTooLong", max: 32767 },
    message: "The text is longer than 32767 characters.",
    kept: ["32767"],
  },
  fieldShape: {
    reason: { name: "fieldShape" },
    message: "The field needs letters, digits or _, and no digit at the start.",
    kept: [],
  },
  fieldTaken: {
    reason: { name: "fieldTaken", field: "price" },
    message: "The table has a column price already.",
    kept: ["price"],
  },
  fieldIsCell: {
    reason: { name: "fieldIsCell", field: "price" },
    message: "price is the name of a cell.",
    kept: ["price"],
  },
};

describe.each(LANGUAGES)("$language texts of a formula error", ({ labels }) => {
  it.each(Object.values(SAMPLES))(
    "translates the text of $reason.name and keeps its values and code names",
    ({ reason, message, kept }) => {
      const text = labels.formulaErrorText(message, reason);

      expect(text.trim()).not.toBe("");
      expect(text).not.toBe(message);
      for (const part of kept) expect(text).toContain(part);
      expect(text).not.toMatch(/undefined|NaN|\[object Object\]/);
    },
  );

  it("keeps the text of an app when the error has no reason", () => {
    expect(labels.formulaErrorText("No rate", null)).toBe("No rate");
  });

  it.each(["number", "boolean", "date", "dateTime"] as const)(
    "names the result type %s in the language of the text",
    (type) => {
      const text = labels.formulaErrorText(`The result is not a ${type}.`, {
        name: "resultNotType",
        type,
      });

      expect(text).toContain(labels.computedColumnTypes[type]);
      // The French name `Date` differs from the id `date` only in case.
      if (type !== "date") expect(text).not.toContain(type);
    },
  );

  it.each(["constructor", "money"])(
    "keeps the type %s as given when the language has no name for it",
    (type) => {
      const text = labels.formulaErrorText(`The result is not a ${type}.`, {
        name: "resultNotType",
        type,
      });

      expect(text).toContain(type);
      expect(text).not.toMatch(/function|undefined|\[object/);
    },
  );

  it.each(["a$&b$1$$c", "{field}", "{name}"])(
    "writes the value %s as given",
    (field) => {
      const text = labels.formulaErrorText(`There is no column ${field}.`, {
        name: "noColumn",
        field,
      });

      expect(text).toContain(field);
    },
  );

  it.each(["newReason", "constructor", "toString"])(
    "keeps the message for the reason %s, which has no text",
    (name) => {
      // A value of an app can hold a name that the types do not allow.
      const reason = { name } as unknown as FormulaErrorReason;

      expect(labels.formulaErrorText("Server text", reason)).toBe(
        "Server text",
      );
    },
  );
});
