import { useEffect } from "react";

import { useTableValue } from "../../core/table-context";

type FormulaEditorModule = typeof import("./FormulaEditor");

let loadedEditor: FormulaEditorModule["default"] | null = null;

/** Loads the code of the formula editor. `DataTable` and the preload share it, so it loads once. */
export async function loadFormulaEditor(): Promise<FormulaEditorModule> {
  const loadedModule = await import("./FormulaEditor");
  loadedEditor = loadedModule.default;
  return loadedModule;
}

/** Returns the formula editor if its code is here, and null before. */
export function getFormulaEditor(): FormulaEditorModule["default"] | null {
  return loadedEditor;
}

/**
 * Loads the formula editor for the next edit. It never rejects: until the code is here, `EditCell`
 * shows `PlainFormulaEditor`, which asks again with each such edit.
 */
export async function preloadFormulaEditor(): Promise<void> {
  try {
    await loadFormulaEditor();
  } catch (error) {
    console.error(error);
  }
}

/**
 * Loads the formula editor as soon as the table has a formula. A person who starts a formula
 * types on at once, so the editor must not wait for its code then. It does not wait for the
 * engine: a table with a data source shows its rows, and takes an edit, before the engine is here.
 */
export default function useFormulaEditorPreload(): void {
  const hasFormulas = useTableValue(
    ({ store }) => store.getState().formulaEngine !== "idle",
  );
  useEffect(() => {
    if (hasFormulas) void preloadFormulaEditor();
  }, [hasFormulas]);
}
