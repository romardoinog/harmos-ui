import Select from "@romardoinog/harmos-ui/Select";

import useLabels from "../../shell/use-labels";
import { type Choices } from "./get-choices";
import { type ValueInputProps } from "./types";

/** Stands for the empty value, because a select list cannot choose "nothing" again. */
const ANY = "";

type OptionInputProps = Omit<ValueInputProps, "column"> & { choices: Choices };

const toKeys = (value: unknown) =>
  (Array.isArray(value) ? value : [value])
    .filter((item) => item != null && item !== "")
    .map(String);

/** The list of the choices of a column. "Any" takes the value away again. */
export function OptionInput({
  choices: { options, values },
  value,
  onChange,
  label,
  disabled,
}: OptionInputProps) {
  const { anyValue } = useLabels();
  const [chosen = ANY] = toKeys(value);
  return (
    <Select
      size="small"
      aria-label={label}
      disabled={disabled}
      options={[{ value: ANY, label: anyValue }, ...options]}
      value={chosen}
      onChange={(_event, key) => onChange(values.get(key ?? ANY) ?? null)}
    />
  );
}

/** The list for `isAnyOf`, where a person ticks several choices. */
export function OptionsInput({
  choices: { options, values },
  value,
  onChange,
  label,
  placeholder,
  disabled,
}: OptionInputProps) {
  return (
    <Select
      multiple
      size="small"
      aria-label={label}
      placeholder={placeholder}
      disabled={disabled}
      options={options}
      value={toKeys(value)}
      onChange={(_event, keys) => {
        const chosen = keys.map((key) => values.get(key) ?? key);
        onChange(chosen.length === 0 ? null : chosen);
      }}
    />
  );
}
