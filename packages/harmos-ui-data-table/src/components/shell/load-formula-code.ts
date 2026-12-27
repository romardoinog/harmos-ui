import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { loadFormulaEditor } from "../editors/use-formula-editor-preload";

let settled: Promise<void> | null = null;

async function load() {
  try {
    await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
  } catch (error) {
    // The table then starts without the code, asks for it once more and shows each formula as text.
    console.error(error);
  }
}

/**
 * Loads the code that a table with formulas needs before it starts: the engine and the editor of a
 * formula. The promise never rejects and stays the same, so `use` can wait for it.
 */
export default function loadFormulaCode(): Promise<void> {
  settled ??= load();
  return settled;
}
