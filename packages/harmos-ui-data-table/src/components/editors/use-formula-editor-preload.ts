import { useEffect } from "react";

import { useTableValue } from "../../core/table-context";

type FormulaEditorModule = typeof import("./FormulaEditor");

let loadedEditor: FormulaEditorModule["default"] | null = null;

/** Loads the code of the formula editor. `EditCell` and the preload share it, so it loads once. */
export async function loadFormulaEditor(): Promise<FormulaEditorModule> {
  const loadedModule = await import("./FormulaEditor");
  loadedEditor = loadedModule.default;
  return loadedModule;
}

/** Returns the formula editor if its code is here, and null before. */
export function getFormulaEditor(): FormulaEditorModule["default"] | null {
  return loadedEditor;
}

async function preload() {
  try {
    await loadFormulaEditor();
  } catch (error) {
    // If the load fails again when the editor opens, `EditCell` shows the field for a text.
    console.error(error);
  }
}

/**
 * Loads the formula editor as soon as the table computes formulas. A person who starts a formula
 * types on at once, so the editor must not wait for its code then.
 */
export default function useFormulaEditorPreload(): void {
  const hasEngine = useTableValue(
    ({ store }) => store.getState().formulaEngine === "ready",
  );
  useEffect(() => {
    if (hasEngine) void preload();
  }, [hasEngine]);
}
