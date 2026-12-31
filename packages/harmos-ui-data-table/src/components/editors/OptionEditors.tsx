import Autocomplete from "@romardoinog/harmos-ui/Autocomplete";
import Select, { type SelectOption } from "@romardoinog/harmos-ui/Select";

import { type CellParams } from "../../types/column";
import useLabels from "../shell/use-labels";
import FloatingFrame from "./FloatingFrame";
import { FILLING_FIELD, FLOATING_FIELD } from "./field-classes";
import { type EditorProps } from "./types";

/** Returns the choices of a cell. They can depend on the row. */
function getRowOptions({
  id,
  row,
  field,
  colDef,
}: CellParams): Array<SelectOption<unknown>> {
  const { valueOptions = [] } = colDef;
  const source =
    typeof valueOptions === "function"
      ? valueOptions({ id, row, field })
      : valueOptions;
  const options: Array<SelectOption<unknown>> = [];
  for (const option of source) {
    const isObject = typeof option === "object";
    options.push(isObject ? option : { value: option, label: String(option) });
  }
  return options;
}

const isEmpty = (value: unknown) => value == null || value === "";

// `Select` and `Autocomplete` take no `aria-describedby`, but they set it for their help text.
// `EditCell` shows the message already, so the help text is only for a screen reader.
const DESCRIPTION = { helperText: "sr-only" };
const FILLING_CLASSES = { ...FILLING_FIELD, ...DESCRIPTION };
const FLOATING_CLASSES = { ...FLOATING_FIELD, ...DESCRIPTION };
// Without the focus, only the first line of the choices shows.
const CLOSED_CLASSES = {
  ...FILLING_CLASSES,
  box: `${FILLING_FIELD.box} *:first:flex-nowrap *:first:overflow-hidden`,
  chip: "shrink-0",
};

/** The editor of a cell with one choice. The list opens at once. "None" empties the cell. */
export function OptionEditor({
  params,
  value,
  label,
  hasError,
  message,
  isSaving,
  isCard,
}: EditorProps) {
  const { emptyOption } = useLabels();
  const { id, field, hasFocus, api } = params;
  const options = getRowOptions(params);
  const empty = options.find((option) => isEmpty(option.value)) ?? null;
  if (empty == null) options.unshift({ value: null, label: emptyOption });
  return (
    <Select<unknown>
      aria-label={label}
      // In row mode several cells start to edit, and only the one with the focus opens.
      defaultOpen={hasFocus}
      readOnly={isSaving}
      variant={isCard ? "outlined" : "standard"}
      classes={isCard ? DESCRIPTION : FILLING_CLASSES}
      error={hasError}
      helperText={message}
      options={options}
      value={isEmpty(value) ? (empty?.value ?? null) : value}
      onChange={(_event, next) => {
        void api.setEditCellValue({ id, field, value: next });
      }}
    />
  );
}

/**
 * The editor of a cell with several choices. A person types to find one. `Autocomplete` has no
 * `readOnly`, but it shows only the draft, and the table refuses a new choice while a save runs.
 */
export function OptionsEditor({
  params,
  value,
  label,
  hasError,
  message,
  isCard,
  isFloating,
}: EditorProps) {
  const { clearValue, openOptions, noOptions } = useLabels();
  const { id, field, api } = params;
  const options = getRowOptions(params);
  const chosen: Array<SelectOption<unknown>> = [];
  for (const item of Array.isArray(value) ? value : []) {
    const option = options.find((known) => Object.is(known.value, item));
    // A value that is no choice any more stays until the person removes it.
    chosen.push(option ?? { value: item, label: String(item) });
  }
  const look = isFloating ? FLOATING_CLASSES : CLOSED_CLASSES;
  return (
    <FloatingFrame cell={params} isFloating={isFloating}>
      <Autocomplete<unknown, true>
        multiple
        aria-label={label}
        clearLabel={clearValue}
        openLabel={openOptions}
        noOptionsText={noOptions}
        classes={isCard ? DESCRIPTION : look}
        error={hasError}
        helperText={message}
        options={options}
        value={chosen}
        onChange={(_event, next) => {
          const values = next.map((option) => option.value);
          void api.setEditCellValue({ id, field, value: values });
        }}
      />
    </FloatingFrame>
  );
}
