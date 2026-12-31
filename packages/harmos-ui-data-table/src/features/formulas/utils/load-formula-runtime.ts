type FormulaRuntimeModule = typeof import("../create-formula-runtime");

let loaded: FormulaRuntimeModule | null = null;
let pending: Promise<FormulaRuntimeModule> | null = null;

async function load(): Promise<FormulaRuntimeModule> {
  try {
    loaded = await import("../create-formula-runtime");
    return loaded;
  } catch (error) {
    // The next table asks again, for example after the network is back.
    pending = null;
    throw error;
  }
}

/** Returns the code that computes formulas. Null before it has loaded. */
export function getFormulaRuntime(): FormulaRuntimeModule | null {
  return loaded;
}

/**
 * Loads the code that computes formulas: the parser, the functions and the engine. Every table of
 * the page shares one load, and a table that starts after it computes its formulas at once.
 */
export default function loadFormulaRuntime(): Promise<FormulaRuntimeModule> {
  pending ??= load();
  return pending;
}
