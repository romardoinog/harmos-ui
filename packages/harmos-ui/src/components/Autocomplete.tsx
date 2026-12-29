import { type ComponentProps, useRef } from "react";
import { Combobox } from "@base-ui/react/combobox";

import useFormValue from "../hooks/useFormValue";
import useKeptFocus from "../hooks/useKeptFocus";
import createStyles, { type StyleState } from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import AutocompleteBox from "../utils/AutocompleteBox";
import AutocompleteOptions from "../utils/AutocompleteOptions";
import { POPUP, POPUP_ITEM, POPUP_LIST } from "../utils/classes";
import {
  FIELD_ACTION,
  FIELD_STYLES,
  FieldFrame,
  type FieldProps,
  type FieldSlot,
} from "../utils/field";
import useCloseWhenDisabled from "../utils/useCloseWhenDisabled";
import { type SelectOption } from "./Select";

const styles = createStyles({
  ...FIELD_STYLES,
  slots: {
    ...FIELD_STYLES.slots,
    // The cross stands inside a larger button, so its 4px of room count for the gap and the end.
    chip: "inline-flex h-7 max-w-full min-w-0 items-center gap-0.5 rounded-lg bg-ink/8 ps-2 pe-1 text-xs font-(weight:--label-weight) outline-none data-highlighted:bg-(--tone) data-highlighted:text-(--on-tone) focus-within:bg-ink/14",
    // With a mouse, a button is its icon plus 2px on each side, and the cross stands 2px before
    // the arrow button. The negative end margin counts the 2px of the arrow button as padding of
    // the box, so the arrow stands as far from the edge as the text at the start. Where a finger
    // points, a button is 36px, and the margin is the room between that button and its icon.
    action: `${FIELD_ACTION} size-[calc(var(--control-icon)+0.25rem)] [button+&]:-ms-1.5 last:-me-0.5 pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]`,
    popup: POPUP,
    list: POPUP_LIST,
    option: POPUP_ITEM,
    empty: "px-4 py-3 text-sm text-muted empty:hidden",
  },
  compoundVariants: [
    // The gap of a small box is 6px and not 8px, so the cross needs 2px less to stand 2px away.
    {
      when: { size: "small" },
      classes: { action: "[button+&]:-ms-1" },
    },
    // A chip has its own side padding, so the box needs less at the start: the first chip stands
    // as far from the start edge as from the top and the bottom edge. `--tag-pad` is that room,
    // set per size further down. The end padding stays, so the arrow does not move.
    {
      when: { multiple: true, hasTags: true },
      classes: { box: "ps-(--tag-pad)" },
    },
    ...FIELD_STYLES.compoundVariants,
    {
      when: { variant: "standard" },
      classes: { action: "last:me-0 pointer-coarse:last:me-0" },
    },
    // With one row of chips, the field is as high as every other field of its size. A thicker
    // border takes its room from the padding. With a mouse, a chip is 20, 24 and 28px high and has
    // 6, 8 and 10px of room above and below. Where a finger points, the buttons at the end make
    // the box higher, so a chip and its cross keep 24, 28 and 28px there.
    {
      when: { multiple: true, size: "small" },
      classes: {
        box: "[--tag-pad:calc(0.375rem_-_var(--default-border-width))] py-(--tag-pad) pointer-coarse:py-[calc(0.25rem-var(--default-border-width))]",
        // The cross of a 20px chip is 16px.
        chip: "h-5 [&>button]:size-4 pointer-coarse:h-6 pointer-coarse:[&>button]:size-5",
        input: "py-0 pointer-coarse:py-0.5",
      },
    },
    {
      when: { multiple: true, size: "medium" },
      classes: {
        box: "[--tag-pad:calc(0.5rem_-_var(--default-border-width))] py-(--tag-pad) pointer-coarse:py-[calc(0.375rem-var(--default-border-width))]",
        chip: "h-6 pointer-coarse:h-7",
        input: "py-0.5",
      },
    },
    {
      when: { multiple: true, size: "large" },
      classes: {
        box: "[--tag-pad:calc(0.625rem_-_var(--default-border-width))] py-(--tag-pad)",
        input: "py-0.5",
      },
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
  /**
   * Receives the text while the person types and after a form reset, for example to load options
   * from a server.
   */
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
  return (
    <FilterField
      {...props}
      field={{ label, helperText, error, disabled, required }}
      overrides={{ className, classes }}
      styleState={{ variant, color, size, fullWidth, error, disabled }}
    />
  );
}

/** The text that the field shows for a chosen option. With `multiple`, the chips show the options. */
function getText(chosen: unknown) {
  const isOption =
    typeof chosen === "object" && chosen != null && "label" in chosen;
  return isOption ? String(chosen.label) : "";
}

/** The frame with the box inside, and the list of matches. */
function FilterField<Value, Multiple extends boolean>({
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
  field,
  overrides,
  styleState,
  ...props
}: Omit<AutocompleteProps<Value, Multiple>, keyof FieldProps> &
  Pick<ComponentProps<typeof FieldFrame>, "field"> & {
    overrides: Pick<AutocompleteProps<Value>, "className" | "classes">;
    styleState: StyleState;
  }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const keepFocus = useKeptFocus();
  const [chosen, setChosen, resets] = useFormValue(
    boxRef,
    value,
    defaultValue,
    undefined,
    (event, next) => onInputChange?.(event, getText(next)),
  );
  const hasTags =
    multiple === true && Array.isArray(chosen) && chosen.length > 0;
  const state = { ...styleState, multiple, hasTags };
  const slot = useSlotClasses("Autocomplete", styles, overrides, state);
  return (
    // The key is on the whole field, because the frame holds the validation error.
    <FieldFrame key={resets} field={field} slot={slot} name={props.name}>
      <Combobox.Root
        {...props}
        {...useCloseWhenDisabled(field.disabled === true)}
        multiple={multiple}
        value={chosen}
        items={loading ? [] : options}
        filter={disableFilter ? null : undefined}
        required={field.required}
        isItemEqualToValue={(option, other) => option.value === other.value}
        onValueChange={(next, details) => {
          setChosen(next);
          onChange?.(details.event, next);
        }}
        onInputValueChange={(text, { event }) => onInputChange?.(event, text)}
      >
        <AutocompleteBox
          boxRef={boxRef}
          input={{ ref: keepFocus, "aria-label": ariaLabel, placeholder }}
          multiple={multiple === true}
          labels={{ clear: clearLabel, open: openLabel }}
          slot={slot}
        />
        <AutocompleteOptions
          slot={slot}
          emptyText={loading ? loadingText : noOptionsText}
        />
      </Combobox.Root>
    </FieldFrame>
  );
}
