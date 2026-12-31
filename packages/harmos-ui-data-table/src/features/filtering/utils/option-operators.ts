import { type BuiltInFilterOperator } from "../types";
import createOperator, {
  createAnyOfOperator,
  EMPTY_OPERATORS,
} from "./create-operator";

/** Returns the text of an option, because a select input and JSON give back texts. */
function readOption(option: unknown): string | null {
  const value =
    typeof option === "object" && option != null && "value" in option
      ? option.value
      : option;
  return value == null || value === "" ? null : String(value);
}

function readBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  return value === "false" ? false : null;
}

function hasOption(cell: unknown, expected: string) {
  if (!Array.isArray(cell)) return readOption(cell) === expected;
  return cell.some((item) => readOption(item) === expected);
}

/** The operators of a column with one choice per cell. */
export const SELECT_OPERATORS: ReadonlyArray<BuiltInFilterOperator> = [
  createOperator({
    value: "is",
    readValue: readOption,
    passes: hasOption,
  }),
  createOperator({
    value: "not",
    readValue: readOption,
    passes: (cell, expected) => !hasOption(cell, expected),
  }),
  createAnyOfOperator(readOption),
];

/** The operators of a column with several choices per cell. */
export const MULTI_SELECT_OPERATORS: ReadonlyArray<BuiltInFilterOperator> = [
  createOperator({
    value: "contains",
    readValue: readOption,
    passes: hasOption,
  }),
  createOperator({
    value: "doesNotContain",
    readValue: readOption,
    passes: (cell, expected) => !hasOption(cell, expected),
  }),
  createAnyOfOperator(readOption),
  ...EMPTY_OPERATORS,
];

/** The operators of a column with yes or no. An empty cell counts as no. */
export const BOOLEAN_OPERATORS: ReadonlyArray<BuiltInFilterOperator> = [
  createOperator({
    value: "is",
    readValue: readBoolean,
    passes: (cell, expected) => Boolean(cell) === expected,
  }),
];
