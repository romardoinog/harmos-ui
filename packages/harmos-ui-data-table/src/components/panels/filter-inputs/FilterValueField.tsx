import { useMemo } from "react";

import { useTableValue } from "../../../core/table-context";
import {
  type FilterItem,
  type FilterOperator,
} from "../../../features/filtering/types";
import { PANELS_LABELS } from "../../../labels/panels";
import useLabels from "../../shell/use-labels";
import AnyOfInput from "./AnyOfInput";
import getChoices from "./get-choices";
import { OptionInput, OptionsInput } from "./OptionInput";
import TextInput from "./TextInput";

/** The props of `FilterValueField`. */
export interface FilterValueFieldProps {
  field: string;
  operator: FilterOperator;
  item: FilterItem;
  /** The name of the field for a screen reader. */
  label: string;
  /** Receives the whole rule with its new value. A typed value comes after `filterDebounceMs`. */
  onChange: (item: FilterItem) => void;
  /** Shows the value without letting a person change it. */
  disabled?: boolean;
  /** Set it in a header filter, where the title stands above the field. */
  isHeaderFilter?: boolean;
}

/** Whether an operator without its own field takes a value: the ones of the table do. */
function takesValue({ value, requiresFilterValue }: FilterOperator) {
  return requiresFilterValue !== false && value in PANELS_LABELS.operators;
}

/**
 * The field for the value of a filter rule: the own field of the operator, or the one of the
 * column type. It draws nothing for an operator without a value, for example `isEmpty`.
 */
export default function FilterValueField({
  field,
  operator,
  item,
  label,
  onChange,
  disabled = false,
  isHeaderFilter = false,
}: FilterValueFieldProps) {
  const labels = useLabels();
  const column = useTableValue((table) => table.api.getColumn(field));
  const choices = useMemo(
    () => (column == null ? null : getChoices(column, labels)),
    [column, labels],
  );
  if (column == null) return null;
  const { InputComponent } = operator;
  if (InputComponent != null) {
    return (
      <InputComponent
        item={item}
        applyValue={onChange}
        column={column}
        isHeaderFilter={isHeaderFilter}
        disabled={disabled}
      />
    );
  }
  if (!takesValue(operator)) return null;

  const isList = operator.value === "isAnyOf";
  const inputProps = {
    value: item.value,
    onChange: (value: unknown) => onChange({ ...item, value }),
    label,
    placeholder: isHeaderFilter ? "" : label,
    disabled,
    isHeaderFilter,
  };
  if (choices != null) {
    const Input = isList ? OptionsInput : OptionInput;
    return <Input {...inputProps} choices={choices} />;
  }
  const Input = isList ? AnyOfInput : TextInput;
  return <Input {...inputProps} column={column} />;
}
