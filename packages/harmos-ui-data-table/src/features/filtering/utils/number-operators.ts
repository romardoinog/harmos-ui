import { type BuiltInFilterOperator } from "../types";
import createOperator, {
  createAnyOfOperator,
  EMPTY_OPERATORS,
} from "./create-operator";

/** Reads a number, also from the text of an input. */
function readNumber(value: unknown): number | null {
  if (value == null) return null;
  // `Number` turns an empty text into 0.
  if (typeof value === "string" && value.trim() === "") return null;
  const number = Number(value);
  return Number.isNaN(number) ? null : number;
}

/** Creates an operator that an empty cell never passes. */
function createNumberOperator(
  value: string,
  passes: (number: number, expected: number) => boolean,
): BuiltInFilterOperator {
  return createOperator({
    value,
    headerLabel: value,
    readValue: readNumber,
    passes(cell, expected) {
      const number = readNumber(cell);
      return number != null && passes(number, expected);
    },
  });
}

/** The operators of a number column. */
const NUMBER_OPERATORS: ReadonlyArray<BuiltInFilterOperator> = [
  createNumberOperator("=", (number, expected) => number === expected),
  createOperator({
    value: "!=",
    headerLabel: "!=",
    readValue: readNumber,
    passes: (cell, expected) => readNumber(cell) !== expected,
  }),
  createNumberOperator(">", (number, expected) => number > expected),
  createNumberOperator(">=", (number, expected) => number >= expected),
  createNumberOperator("<", (number, expected) => number < expected),
  createNumberOperator("<=", (number, expected) => number <= expected),
  ...EMPTY_OPERATORS,
  createAnyOfOperator(readNumber),
];

export default NUMBER_OPERATORS;
