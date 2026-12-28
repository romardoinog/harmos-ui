import { useRef } from "react";
import { Combobox } from "@base-ui/react/combobox";

import useFormValue from "../hooks/useFormValue";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import AutocompleteBox from "../utils/AutocompleteBox";
import { POPUP, POPUP_ITEM, POPUP_LIST } from "../utils/classes";
import {
  FIELD_ACTION,
  FIELD_STYLES,
  FieldFrame,
  type FieldProps,
  type FieldSlot,
} from "../utils/field";
import getOptionKey from "../utils/getOptionKey";
import useCloseWhenDisabled from "../utils/useCloseWhenDisabled";
import { type SelectOption } from "./Select";

import { CheckIcon } from "../utils/icons";

const styles = createStyles({
  ...FIELD_STYLES,
  slots: {
    ...FIELD_STYLES.slots,
    // The cross stands inside a larger button, so its 4px of room count for the gap and the end.
    chip: "inline-flex h-7 max-w-full min-w-0 items-center gap-0.5 rounded-lg bg-ink/8 ps-2 pe-1 text-xs font-(weight:--label-weight) outline-none data-highlighted:bg-(--tone) data-highlighted:text-(--on-tone) focus-within:bg-ink/14",
    action: FIELD_ACTION,
    popup: POPUP,
    list: POPUP_LIST,
    option: POPUP_ITEM,
    empty: "px-4 py-3 text-sm text-muted empty:hidden",
  },
  compoundVariants: [
    // The arrow stands inside a larger button. The negative margin puts it as far from the edge
    // as the text at the start.
    {
      when: { size: "small" },
      classes: { action: "last:-me-1 pointer-coarse:last:-me-2.5" },
    },
    {
      when: { size: "medium" },
      classes: { action: "last:-me-0.75 pointer-coarse:last:-me-2.25" },
    },
    {
      when: { size: "large" },
      classes: { action: "last:-me-0.5 pointer-coarse:last:-me-2" },
    },
    ...FIELD_STYLES.compoundVariants,
    {
      when: { variant: "standard" },
      classes: { action: "last:me-0 pointer-coarse:last:me-0" },
    },
    // With one row of chips, the field is as high as every other field of its size. A thicker
    // border takes its room from the padding.
    {
      when: { multiple: true, size: "small" },
      classes: {
        box: "py-[calc(0.25rem-var(--default-border-width))]",
        chip: "h-6",
      },
    },
    {
      when: { multiple: true, size: "medium" },
      classes: { box: "py-[calc(0.375rem-var(--default-border-width))]" },
    },
    {
      when: { multiple: true, size: "large" },
      classes: { box: "py-[calc(0.625rem-var(--default-border-width))]" },
    },
  ],
});

/** The props of `Autocomplete`. */
export interface AutocompleteProps<Value, Multiple extends boolean = false>
  extends Omit<FieldProps, "classes"> {
  /** The choices, in display order. */
  options: ReadonlyArray<SelectOption<Value>>;
  /** The chosen option, or the chosen options with `multiple`. */
  value?: Combobox.Root.Props<SelectOption<Value>, Multiple>["value"];
  defaultValue?: Combobox.Root.Props<
    SelectOption<Value>,
    Multiple
  >["defaultValue"];
  multiple?: Multiple;
  /**
   * Shows every option of `options`, whatever the person types. Set it if a server picks the
   * options, because the label of a match does not have to contain the text.
   */
  disableFilter?: boolean;
  name?: string;
  placeholder?: string;
  /** Shown if no option matches the text. */
  noOptionsText?: string;
  /** Shows `loadingText` in place of the options. */
  loading?: boolean;
  loadingText?: string;
  /** The name of the button that empties the field, for a screen reader. */
  clearLabel?: string;
  /** The name of the button that opens the list, for a screen reader. */
  openLabel?: string;
  /** Names the field for a screen reader if it has no `label`. */
  "aria-label"?: string;
  /** Receives the event and the chosen option: an array with `multiple`, else an option or null. */
  onChange?: (
    event: Event,
    value: Parameters<
      NonNullable<
        Combobox.Root.Props<SelectOption<Value>, Multiple>["onValueChange"]
      >
    >[0],
  ) => void;
  /** Receives the text while the person types, for example to load options from a server. */
  onInputChange?: (event: Event, text: string) => void;
  classes?: SlotClasses<
    FieldSlot | "chip" | "action" | "popup" | "list" | "option" | "empty"
  >;
}

/** A field that filters a long list while the person types. */
export default function Autocomplete<Value, Multiple extends boolean = false>(
  inProps: AutocompleteProps<Value, Multiple>,
) {
  const {
    label,
    helperText,
    error = false,
    disabled = false,
    required = false,
    variant = "outlined",
    color = "primary",
    size = "medium",
    fullWidth = true,
    className,
    classes,
    ...props
  } = useThemeProps("Autocomplete", inProps);
  const { multiple } = props;
  const slot = useSlotClasses(
    "Autocomplete",
    styles,
    { className, classes },
    { variant, color, size, fullWidth, error, disabled, multiple },
  );
  return (
    <FieldFrame
      field={{ label, helperText, error, disabled, required }}
      slot={slot}
      name={props.name}
    >
      <FilterControl
        {...props}
        disabled={disabled}
        required={required}
        slot={slot}
      />
    </FieldFrame>
  );
}

/** The part inside the frame: the box, and the list of matches. */
function FilterControl<Value, Multiple extends boolean>({
  options,
  multiple,
  value,
  // TypeScript cannot link the check of `multiple` to the type `Multiple`, so this needs a cast.
  defaultValue = (multiple === true ? [] : null) as typeof value,
  disableFilter = false,
  placeholder,
  noOptionsText = "No options",
  loading = false,
  loadingText = "Loading…",
  clearLabel = "Clear",
  openLabel = "Open",
  "aria-label": ariaLabel,
  onChange,
  onInputChange,
  disabled,
  required,
  slot,
  ...props
}: Omit<
  AutocompleteProps<Value, Multiple>,
  Exclude<keyof FieldProps, "disabled" | "required">
> & { slot: ReturnType<typeof styles> }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useFormValue(boxRef, value, defaultValue);
  return (
    <Combobox.Root
      {...props}
      {...useCloseWhenDisabled(disabled)}
      multiple={multiple}
      value={chosen}
      items={loading ? [] : options}
      filter={disableFilter ? null : undefined}
      required={required}
      isItemEqualToValue={(option, other) => option.value === other.value}
      onValueChange={(next, details) => {
        setChosen(next);
        onChange?.(details.event, next);
      }}
      onInputValueChange={(text, { event }) => onInputChange?.(event, text)}
    >
      <AutocompleteBox
        boxRef={boxRef}
        input={{ "aria-label": ariaLabel, placeholder }}
        multiple={multiple === true}
        labels={{ clear: clearLabel, open: openLabel }}
        slot={slot}
      />
      <Options slot={slot} emptyText={loading ? loadingText : noOptionsText} />
    </Combobox.Root>
  );
}

/** The list of matches below the field. */
function Options({
  slot,
  emptyText,
}: {
  slot: Readonly<Record<"popup" | "empty" | "list" | "option", string>>;
  emptyText: string;
}) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={6} className="z-50 outline-none">
        <Combobox.Popup className={slot.popup}>
          <Combobox.Empty className={slot.empty}>{emptyText}</Combobox.Empty>
          <Combobox.List className={`${slot.list} data-empty:p-0`}>
            {(option: SelectOption<unknown>) => (
              <Combobox.Item
                key={getOptionKey(option)}
                value={option}
                disabled={option.disabled}
                className={slot.option}
              >
                <span className="min-w-0 flex-1">{option.label}</span>
                <Combobox.ItemIndicator className="shrink-0 text-lg">
                  <CheckIcon />
                </Combobox.ItemIndicator>
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}
