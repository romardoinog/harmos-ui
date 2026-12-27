import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type EditCellProps } from "../types";
import { getDraft, getRowDrafts, omitKey, setDrafts } from "./draft-state";

/** Waits for a check, and returns the other props if it rejects. */
async function getCheckedProps(
  check: Promise<EditCellProps>,
  failed: EditCellProps,
): Promise<EditCellProps> {
  try {
    return await check;
  } catch {
    return failed;
  }
}

/**
 * Runs `preProcessEditCellProps` for a draft and stores its result. A check that throws or rejects
 * counts as an error of the value. Resolves with false if the value is not valid, and with null if
 * a newer check replaced this one.
 */
export default async function checkDraft(
  table: Table,
  { id, field }: { id: RowId; field: string },
  hasChanged: boolean,
): Promise<boolean | null> {
  const row = table.api.getRow(id);
  const draft = getDraft(table, id, field);
  const column = table.api.getColumn(field);
  if (row == null || draft == null || column == null) return false;
  if (column.preProcessEditCellProps == null) return !draft.error;

  const isRowMode = table.store.getProps().editMode === "row";
  const failed: EditCellProps = { ...draft, error: true };
  let result: EditCellProps | Promise<EditCellProps>;
  try {
    result = column.preProcessEditCellProps({
      id,
      row,
      props: draft,
      hasChanged,
      otherFieldsProps: isRowMode
        ? omitKey(getRowDrafts(table, id) ?? {}, field)
        : {},
    });
  } catch {
    result = failed;
  }
  if (result instanceof Promise) {
    const processing = { ...draft, isProcessingProps: true };
    setDrafts(table, id, { [field]: processing });
    result = await getCheckedProps(result, failed);
    if (!Object.is(getDraft(table, id, field), processing)) return null;
  }
  setDrafts(table, id, {
    // Only `valueParser` changes the value.
    [field]: { ...result, value: draft.value, isProcessingProps: false },
  });
  return !result.error;
}
