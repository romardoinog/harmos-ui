import { type Table } from "../../../core/table";
import { removeFormulaEscape } from "../../../core/utils/formula-escape";
import { type RowId } from "../../rows/types";
import createPastedRows, { canCreateRows } from "./create-pasted-rows";
import { getCellDelimiter } from "./get-copy-text";
import getPasteTargets, { type PasteTargets } from "./get-paste-targets";
import parsePastedValue from "./parse-pasted-value";
import runPasteStep, { type RowValues, saveRowValues } from "./run-paste-step";
import splitPastedText from "./split-pasted-text";

/** Turns the texts into values, and leaves out each cell that cannot take one. */
function getRowValues(
  table: Table,
  { cells, origin }: PasteTargets,
): RowValues {
  const { api } = table;
  const values = new Map<RowId, Record<string, unknown>>();
  for (const { id, field, text } of cells) {
    const row = api.getRow(id);
    const column = api.getColumn(field);
    if (row == null || column == null || !api.isCellEditable(id, field)) {
      continue;
    }
    const parsed = parsePastedValue(table, column, { id, row, origin }, text);
    if (parsed == null) continue;
    const rowValues = values.get(id) ?? {};
    rowValues[field] = parsed.value;
    values.set(id, rowValues);
  }
  return values;
}

/** Creates the paste of a text into the table. */
export default function createPaste(
  table: Table,
): (text: string) => Promise<void> {
  let isAddingRows = false;

  /** Asks the app first. A rejection of its promise cancels the paste. */
  async function isAllowed(data: ReadonlyArray<ReadonlyArray<string>>) {
    try {
      await table.store.getProps().onBeforeClipboardPasteStart?.({ data });
      return true;
    } catch {
      return false;
    }
  }

  return async (text) => {
    if (text === "") return;
    const { splitClipboardPastedText = splitPastedText } =
      table.store.getProps();
    // Here and not in the parser of a cell, because a fill or a typed text has no added apostrophe.
    const data = splitClipboardPastedText(text, getCellDelimiter(table)).map(
      (cells) => cells.map(removeFormulaEscape),
    );
    // The app can open a dialog now, so the paste keeps the cells of this moment.
    const targets = getPasteTargets(table, data);
    const { extraData, fields } = targets;
    if (!(await isAllowed(data))) return;

    table.store.getProps().onClipboardPasteStart?.({ data });
    const end = await runPasteStep(table, data, async (result) => {
      await saveRowValues(table, getRowValues(table, targets), result);
      if (extraData.length === 0 || isAddingRows || !canCreateRows(table)) {
        return;
      }
      isAddingRows = true;
      try {
        const rows = await createPastedRows(table, { extraData, fields });
        for (const [id, row] of rows) result.createdRows.set(id, row);
      } finally {
        isAddingRows = false;
      }
    });
    table.store.getProps().onClipboardPasteEnd?.(end);
  };
}
