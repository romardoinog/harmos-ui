import { type Table } from "../../../core/table";
import isSameValue from "../../editing/utils/is-same-value";
import { type RowId } from "../../rows/types";
import { type HistoryStep } from "../types";
import { type HistoryStacks } from "./create-stacks";
import { type RowChange, readField } from "./get-row-change";

/** Whether the row still holds the values that the step left there. */
function holdsValues(
  table: Table,
  id: RowId,
  values: Readonly<Record<string, unknown>>,
) {
  const { api, selectors } = table;
  // Not `getRow`: with `throttleRowsMs`, the saved row can still wait.
  const row = selectors.latestRow(id);
  if (row == null) return false;
  for (const field of Object.keys(values)) {
    // A key without a column is not visible, and a server can change it, for example a time stamp.
    if (api.getColumn(field) == null) continue;
    // A cell in edit mode is on its way to a new value, which becomes the next step.
    if (api.getCellMode(id, field) === "edit") continue;
    if (!isSameValue(readField(table, row, field), values[field])) return false;
  }
  return true;
}

/**
 * Creates the step for an edit or a paste. The values go back through `saveCellValues`, so the
 * app saves an undo in the same way as an edit.
 */
export default function createChangeStep(
  table: Table,
  stacks: Pick<HistoryStacks, "setOwnRows">,
  changes: ReadonlyArray<RowChange>,
  createdRows: ReadonlyMap<RowId, object>,
): HistoryStep {
  const { api, selectors } = table;
  // The rows that a failed run has changed already. The next try leaves them out.
  const doneIds = new Set<RowId>();
  let hasCreatedRows = true;

  async function save(version: "before" | "after") {
    const savedRows = new Map<RowId, object>();
    stacks.setOwnRows(savedRows);
    const waiting = changes.filter(({ id }) => !doneIds.has(id));
    const results = await Promise.allSettled(
      waiting.map(async ({ id, [version]: values }) => {
        const { oldRow, newRow } = await api.saveCellValues(id, values);
        if (!Object.is(oldRow, newRow)) savedRows.set(id, newRow);
        doneIds.add(id);
      }),
    );
    // Only after every row, because each saved row must be known as a part of this step.
    for (const result of results) {
      if (result.status === "rejected") throw result.reason;
    }
    doneIds.clear();
  }

  return {
    async undo() {
      await save("before");
      if (createdRows.size === 0) return;
      hasCreatedRows = false;
      api.updateRows(
        [...createdRows.values()].map((row) => ({
          ...row,
          _action: "delete" as const,
        })),
      );
    },
    async redo() {
      // A failed redo has added them already.
      if (!hasCreatedRows) api.updateRows([...createdRows.values()]);
      hasCreatedRows = true;
      await save("after");
    },
    // It does not ask whether the rows are visible: the step of a hidden row still fits the data.
    isValid(direction) {
      for (const id of createdRows.keys()) {
        const hasRow = selectors.latestRow(id) != null;
        if (hasRow !== hasCreatedRows) return false;
      }
      for (const { id, before, after } of changes) {
        const isAfter = (direction === "undo") !== doneIds.has(id);
        if (!holdsValues(table, id, isAfter ? after : before)) return false;
      }
      return true;
    },
  };
}
