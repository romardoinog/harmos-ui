import { type Table } from "../../../core/table";
import { type EditCellProps } from "../../editing/types";
import isSameValue from "../../editing/utils/is-same-value";
import { type RowId } from "../../rows/types";
import { type RowValues } from "./run-paste-step";

type Values = Readonly<Record<string, unknown>>;

/** Returns what `editMode="row"` gives to a check: the pasted or else the current values. */
function getOtherFields(
  { api, store }: Table,
  { id, field }: { id: RowId; field: string },
  values: Values,
) {
  const others: Record<string, EditCellProps> = {};
  if (store.getProps().editMode !== "row") return others;
  for (const { field: other } of api.getVisibleColumns()) {
    if (other === field || !api.isCellEditable(id, other)) continue;
    const isPasted = Object.hasOwn(values, other);
    const value = isPasted ? values[other] : api.getCellValue(id, other);
    others[other] = { value };
  }
  return others;
}

/** Asks `preProcessEditCellProps` of the column, as an editor does. */
async function isAccepted(
  table: Table,
  { id, field }: { id: RowId; field: string },
  values: Values,
) {
  const { api } = table;
  const column = api.getColumn(field);
  const row = api.getRow(id);
  if (column?.preProcessEditCellProps == null || row == null) return true;
  const value = values[field];
  try {
    const result = await column.preProcessEditCellProps({
      id,
      row,
      props: { value },
      hasChanged: !isSameValue(value, api.getCellValue(id, field)),
      otherFieldsProps: getOtherFields(table, { id, field }, values),
    });
    return !result.error;
  } catch {
    // A check that throws or rejects counts as an error of the value.
    return false;
  }
}

/** Leaves out each value of a paste or a fill that the check of its column refuses. */
export default async function dropRefusedValues(
  table: Table,
  valuesById: RowValues,
): Promise<RowValues> {
  const rows = await Promise.all(
    [...valuesById].map(async ([id, values]): Promise<[RowId, Values]> => {
      const entries = Object.entries(values);
      const answers = await Promise.all(
        entries.map(([field]) => isAccepted(table, { id, field }, values)),
      );
      const accepted = entries.filter((_, index) => answers[index] === true);
      return [id, Object.fromEntries(accepted)];
    }),
  );
  return new Map(rows);
}
