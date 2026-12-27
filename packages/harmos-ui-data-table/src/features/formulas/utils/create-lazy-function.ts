import {
  type FormulaArgument,
  type FormulaContext,
  type FormulaError,
  type FormulaFunction,
  type FormulaScalar,
} from "../types";

/** Computes one argument when the function asks for it. */
export type LazyArgument = () => FormulaArgument;

/** A function that can leave arguments out, for example the branch that `IF` does not take. */
export interface LazyFormulaFunction extends FormulaFunction {
  applyLazy: (
    args: ReadonlyArray<LazyArgument>,
    context: FormulaContext,
  ) => FormulaScalar | FormulaError;
}

/** Says if a function computes its own arguments. */
export function isLazyFunction(
  definition: FormulaFunction,
): definition is LazyFormulaFunction {
  return "applyLazy" in definition;
}

/** Creates a lazy function. Its `apply` also works for an app that calls it with values. */
export default function createLazyFunction(
  definition: Omit<LazyFormulaFunction, "apply">,
): LazyFormulaFunction {
  return {
    ...definition,
    apply: (args, context) =>
      definition.applyLazy(
        args.map((value) => () => value),
        context,
      ),
  };
}
