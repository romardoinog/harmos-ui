import { type SelectOption } from "@romardoinog/harmos-ui/Select";

import { type ColumnState, type ColumnType } from "../../../types/column";
import { type DataTableLabels } from "../../../types/labels";

/** The choices of a column with the text that stands for each value in the list. */
export interface Choices {
  options: ReadonlyArray<SelectOption<string>>;
  /** The values of the app by that text, so a filter gets a number back and not its text. */
  values: ReadonlyMap<string, unknown>;
}

const TYPES_WITH_CHOICES: ReadonlySet<ColumnType> = new Set([
  "boolean",
  "singleSelect",
  "multiSelect",
]);

function getSource(
  { type, field, valueOptions = [] }: ColumnState,
  { yes, no }: DataTableLabels,
) {
  if (type === "boolean") {
    return [
      { value: true, label: yes },
      { value: false, label: no },
    ];
  }
  if (typeof valueOptions !== "function") return valueOptions;
  return valueOptions({ id: null, row: null, field });
}

/** Returns what a person can pick in a filter of the column. Null if the person types a value. */
export default function getChoices(
  column: ColumnState,
  labels: DataTableLabels,
): Choices | null {
  if (!TYPES_WITH_CHOICES.has(column.type)) return null;
  const options: Array<SelectOption<string>> = [];
  const values = new Map<string, unknown>();
  for (const option of getSource(column, labels)) {
    const isObject = typeof option === "object";
    const value = isObject ? option.value : option;
    const key = String(value);
    values.set(key, value);
    options.push({ value: key, label: isObject ? option.label : key });
  }
  return { options, values };
}
