import {
  type BinaryNode,
  type CallNode,
  type FormulaNode,
  type ReferenceNode,
} from "../nodes";
import {
  type FormulaArgument,
  type FormulaContext,
  type FormulaError,
  type FormulaFunction,
  type FormulaRange,
  type FormulaScalar,
} from "../types";
import applyOperator from "./apply-operator";
import { isLazyFunction, type LazyArgument } from "./create-lazy-function";
import FormulaPause from "./formula-pause";
import {
  createFormulaError,
  isEmpty,
  isFormulaError,
  isFormulaRange,
  toBoolean,
  toFinite,
  toNumber,
  toScalar,
  toText,
} from "./formula-values";
import { type FormulaFunctionMap } from "./get-function-map";
import { readScalarArgument } from "./read-arguments";

/** What a formula needs from the table. */
export interface FormulaScope {
  functions: FormulaFunctionMap;
  currentCell: FormulaContext["currentCell"];
  /** It can throw a `FormulaPause`, if another cell must be computed first. */
  readReference: (node: ReferenceNode) => FormulaArgument;
}

function evaluateScalar(node: FormulaNode, scope: FormulaScope) {
  return readScalarArgument(evaluateNode(node, scope));
}

/** Walks down the left side in a loop, so a sum of thousands of parts fits on the stack. */
function evaluateBinary(node: BinaryNode, scope: FormulaScope) {
  const steps: Array<BinaryNode> = [];
  let first: FormulaNode = node;
  while (first.kind === "binary") {
    steps.push(first);
    first = first.left;
  }
  let value = evaluateScalar(first, scope);
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step == null || isFormulaError(value)) break;
    const right = evaluateScalar(step.right, scope);
    if (isFormulaError(right)) return right;
    value = applyOperator(step.operator, value, right);
  }
  return value;
}

// Every row can read the same column, so one search per range must do.
const firstErrors = new WeakMap<FormulaRange, FormulaError | null>();

function getFirstError(range: FormulaRange): FormulaError | null {
  const known = firstErrors.get(range);
  if (known !== undefined) return known;
  const error = range.values.find(isFormulaError) ?? null;
  firstErrors.set(range, error);
  return error;
}

/** Returns the error that an argument passes on. Null if the function can use the argument. */
function getArgumentError(
  definition: FormulaFunction,
  value: FormulaArgument,
): FormulaError | null {
  const acceptsErrors = definition.acceptsErrors === true;
  if (!isFormulaRange(value)) {
    return isFormulaError(value) && !acceptsErrors ? value : null;
  }
  if (definition.acceptsRanges !== true) {
    const { functionName } = definition;
    return createFormulaError(
      "#VALUE!",
      `${functionName} does not take a range.`,
      { name: "noRangeArgument", functionName },
    );
  }
  if (acceptsErrors) return null;
  return getFirstError(value);
}

/** Runs the code of a function. A mistake in the code of the app becomes an `#ERROR!`. */
function applyFunction(
  definition: FormulaFunction,
  args: ReadonlyArray<FormulaArgument>,
  context: FormulaContext,
): FormulaScalar | FormulaError {
  try {
    return toFinite(toScalar(definition.apply(args, context)));
  } catch (error) {
    if (error instanceof FormulaPause) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    return createFormulaError("#ERROR!", reason);
  }
}

/** Returns the `#NAME?` or `#VALUE!` of a call that cannot work. */
export function getCallError(
  functions: FormulaFunctionMap,
  functionName: string,
  argCount: number,
): FormulaError | null {
  const definition = functions.get(functionName);
  if (definition == null) {
    return createFormulaError(
      "#NAME?",
      `There is no function ${functionName}.`,
      { name: "noFunction", functionName },
    );
  }
  const { minArgs, maxArgs } = definition;
  if (argCount >= minArgs && (maxArgs === null || argCount <= maxArgs)) {
    return null;
  }
  return createFormulaError(
    "#VALUE!",
    `${functionName} has a wrong number of arguments.`,
    { name: "wrongArgumentCount", functionName },
  );
}

function evaluateCall(
  { functionName, args }: CallNode,
  scope: FormulaScope,
): FormulaScalar | FormulaError {
  const { functions, currentCell } = scope;
  const callError = getCallError(functions, functionName, args.length);
  if (callError != null) return callError;
  const definition = functions.get(functionName);
  if (definition == null) return null;

  const context = { toNumber, toText, toBoolean, isEmpty, currentCell };
  if (isLazyFunction(definition)) {
    const lazyArgs: Array<LazyArgument> = [];
    for (const arg of args) lazyArgs.push(() => evaluateNode(arg, scope));
    return definition.applyLazy(lazyArgs, context);
  }
  const values: Array<FormulaArgument> = [];
  for (const arg of args) {
    const value = evaluateNode(arg, scope);
    const error = getArgumentError(definition, value);
    if (error != null) return error;
    values.push(value);
  }
  return applyFunction(definition, values, context);
}

function evaluateNode(node: FormulaNode, scope: FormulaScope): FormulaArgument {
  switch (node.kind) {
    case "literal":
      return node.value;
    case "reference":
      return scope.readReference(node);
    case "binary":
      return evaluateBinary(node, scope);
    case "call":
      return evaluateCall(node, scope);
    case "unary": {
      const value = evaluateScalar(node.operand, scope);
      if (isFormulaError(value)) return value;
      const number = toNumber(value);
      if (isFormulaError(number)) return number;
      return node.operator === "-" ? -number : number;
    }
  }
}

/** Computes a parsed formula. The result is never `NaN`, `Infinity` or `-0`. */
export default function evaluateFormula(
  root: FormulaNode,
  scope: FormulaScope,
): FormulaScalar | FormulaError {
  const value = toFinite(evaluateScalar(root, scope));
  // `=-a` of 0 is -0, which a number format shows with its sign.
  return value === 0 ? 0 : value;
}
