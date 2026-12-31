import { type RowId } from "../rows/types";
import { type FormulaError, type FormulaScalar } from "./types";

/** A place in the shown table, counted from 1. `relative` is an A1 part without a `$`. */
export interface PositionAddress {
  by: "position" | "relative";
  position: number;
}

/** The column of a reference to one cell. */
export type ColumnAddress = { by: "field"; field: string } | PositionAddress;

/** The row of a reference to one cell. */
export type RowAddress = { by: "id"; id: RowId } | PositionAddress;

/** One edge of a range. The value of an `anchor` is the distance from the cell of the formula. */
export interface RangeEnd {
  by: PositionAddress["by"] | "fixed" | "anchor";
  value: number;
}

/** The four edges of a `RANGE_REF`, for example of `B2:C5`. */
export interface RangeReference {
  kind: "range";
  columnFrom: RangeEnd;
  rowFrom: RangeEnd;
  columnTo: RangeEnd;
  rowTo: RangeEnd;
}

/** One cell in any row. */
export interface CellReference {
  kind: "cell";
  column: ColumnAddress;
  row: RowAddress;
}

/** What a formula can read: a cell of its own row, another cell, a whole column or a range. */
export type FormulaReference =
  | { kind: "field"; field: string }
  | CellReference
  | { kind: "column"; column: ColumnAddress }
  | RangeReference;

export type ComparisonOperator = "=" | "<>" | "<" | "<=" | ">" | ">=";

export type BinaryOperator =
  ComparisonOperator | "&" | "+" | "-" | "*" | "/" | "^";

/** A reference in a formula. `isFormatted` asks for the shown text instead of the value. */
export interface ReferenceNode {
  kind: "reference";
  reference: FormulaReference;
  isFormatted: boolean;
}

export interface CallNode {
  kind: "call";
  /** In capital letters. */
  functionName: string;
  args: ReadonlyArray<FormulaNode>;
}

export interface BinaryNode {
  kind: "binary";
  operator: BinaryOperator;
  left: FormulaNode;
  right: FormulaNode;
}

/** One step of a formula, as the parser returns it. */
export type FormulaNode =
  | { kind: "literal"; value: FormulaScalar | FormulaError }
  | { kind: "unary"; operator: "+" | "-"; operand: FormulaNode }
  | ReferenceNode
  | CallNode
  | BinaryNode;

/** The place of a part in the text of the formula. The end is not part of it. */
export interface TextSpan {
  start: number;
  end: number;
}

/** A reference with its place in the text. `outer` also covers the `FORMATTED(…)` around it. */
export interface LocatedReference extends TextSpan {
  reference: FormulaReference;
  isFormatted: boolean;
  outer: TextSpan;
}

/** A called function with the place of its name in the text. */
export interface LocatedCall extends TextSpan {
  functionName: string;
  argCount: number;
  /** The place of the closing bracket in the text. */
  argsEnd: number;
}

/** A formula without a syntax error. */
export interface ParsedFormula {
  kind: "formula";
  root: FormulaNode;
  /** In the order of the text. */
  references: ReadonlyArray<LocatedReference>;
  calls: ReadonlyArray<LocatedCall>;
}
