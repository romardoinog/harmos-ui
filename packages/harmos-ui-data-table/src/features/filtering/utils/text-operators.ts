import { type BuiltInFilterOperator } from "../types";
import createOperator, {
  createAnyOfOperator,
  EMPTY_OPERATORS,
} from "./create-operator";

/** Returns the text without its letter case. An empty cell has none. */
function readText(value: unknown): string | null {
  if (value == null || value === "") return null;
  return String(value).toLowerCase();
}

function createTextOperator(
  value: string,
  passes: (text: string, expected: string) => boolean,
): BuiltInFilterOperator {
  return createOperator({
    value,
    readValue: readText,
    passes: (cell, expected) => passes(readText(cell) ?? "", expected),
  });
}

/** The operators of a text column. */
const TEXT_OPERATORS: ReadonlyArray<BuiltInFilterOperator> = [
  createTextOperator("contains", (text, expected) => text.includes(expected)),
  createTextOperator(
    "doesNotContain",
    (text, expected) => !text.includes(expected),
  ),
  createTextOperator("equals", (text, expected) => text === expected),
  createTextOperator("doesNotEqual", (text, expected) => text !== expected),
  createTextOperator("startsWith", (text, expected) =>
    text.startsWith(expected),
  ),
  createTextOperator("endsWith", (text, expected) => text.endsWith(expected)),
  ...EMPTY_OPERATORS,
  createAnyOfOperator(readText),
];

export default TEXT_OPERATORS;
