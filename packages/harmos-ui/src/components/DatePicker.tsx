import { type Ref, useId, useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";

import useCalendarValue, { toDateRange } from "../hooks/useCalendarValue";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, POPUP } from "../utils/classes";
import {
  CalendarPopup,
  DateBox,
  getText,
  runAfterLeave,
  toDateText,
} from "../utils/DatePickerParts";
import {
  FIELD_ACTION,
  FIELD_ICON,
  FIELD_STYLES,
  FieldFrame,
  type FieldProps,
  type FieldSlot,
} from "../utils/field";
import Calendar, { type CalendarProps, type DateRange } from "./Calendar";

const styles = createStyles({
  ...FIELD_STYLES,
  slots: {
    ...FIELD_STYLES.slots,
    box: `${FIELD_STYLES.slots.box} has-data-popup-open:border-(--tone-text) group-data-invalid/field:has-data-popup-open:border-stop`,
    // The invisible ::after covers the box, so a press on the edge or the icon opens the calendar.
    input: `${FIELD_STYLES.slots.input} cursor-default truncate text-start after:absolute after:inset-0 data-placeholder:text-muted`,
    icon: FIELD_ICON,
    // It is positioned, so it stays above the ::after of the button.
    clear: `relative ${FIELD_ACTION} ${FOCUS_RING}`,
    popup: `${POPUP} max-h-(--available-height) max-w-(--available-width) overflow-y-auto p-3`,
  },
});

/** The props of `DatePicker`. */
export interface DatePickerProps<Range extends boolean = false>
  extends Omit<FieldProps, "classes">,
    Pick<
      CalendarProps<Range>,
      | "range"
      | "value"
      | "defaultValue"
      | "onChange"
      | "minDate"
      | "maxDate"
      | "shouldDisableDate"
      | "numberOfMonths"
      | "showMonthSelect"
      | "weekStartsOn"
      | "locale"
    > {
  /** The text of the empty field. */
  placeholder?: string;
  /** Turns a date into the text of the field. Without it, the text follows `locale`. */
  format?: (date: Date) => string;
  /** Tells a screen reader that a `required` field needs a date. It is "Required" by default. */
  requiredLabel?: string;
  /** Shows a button that empties the field. */
  clearable?: boolean;
  /** The name of the button that empties the field, for a screen reader. */
  clearLabel?: string;
  /** Sends the date with a form as `YYYY-MM-DD`. A range sends `<name>-start` and `<name>-end`. */
  name?: string;
  /** The id of the button that opens the calendar. The `ref` receives the same button. */
  id?: string;
  ref?: Ref<HTMLButtonElement>;
  /** Runs without an event when the focus leaves the field and its calendar. */
  onBlur?: () => void;
  /** Names the field for a screen reader if it has no `label`. */
  "aria-label"?: string;
  "aria-describedby"?: string;
  classes?: SlotClasses<FieldSlot | "icon" | "clear" | "popup">;
}

/** A field that opens a `Calendar` to pick a date or a range. */
export default function DatePicker<Range extends boolean = false>(
  inProps: DatePickerProps<Range>,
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
    id,
    className,
    classes,
    ...props
  } = useThemeProps("DatePicker", inProps);
  const generatedId = useId();
  const slot = useSlotClasses(
    "DatePicker",
    styles,
    { className, classes },
    { variant, color, size, fullWidth, error, disabled },
  );
  return (
    <FieldFrame
      field={{ label, helperText, error, disabled, required }}
      slot={slot}
    >
      <DateControl
        {...props}
        buttonId={id ?? generatedId}
        color={color}
        disabled={disabled}
        required={required}
        hasName={label != null || props["aria-label"] != null}
        slot={slot}
      />
    </FieldFrame>
  );
}

/** The part inside the frame: the box, the calendar, and the inputs for a form. */
function DateControl<Range extends boolean>({
  range,
  value: inValue,
  defaultValue,
  onChange,
  placeholder = range === true ? "Pick a range" : "Pick a date",
  locale,
  format,
  requiredLabel = "Required",
  clearable = false,
  clearLabel = "Clear",
  name,
  buttonId,
  ref,
  onBlur,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  hasName,
  disabled,
  required,
  slot,
  ...calendar
}: Omit<DatePickerProps<Range>, "id" | "className" | "classes"> & {
  buttonId: string;
  hasName: boolean;
  disabled: boolean;
  required: boolean;
  slot: ReturnType<typeof styles>;
}) {
  const state = { range, value: inValue, defaultValue, onChange };
  const boxRef = useRef<HTMLDivElement>(null);
  const { dates, value, setDates } = useCalendarValue(boxRef, state);
  const [isOpen, setIsOpen] = useState(false);
  // Without this, the calendar would still take a pick, or open again by itself later.
  if (disabled && isOpen) setIsOpen(false);
  const text = getText(dates, locale, format);
  const isComplete = range !== true || dates.end != null;
  const requiredState = {
    label: requiredLabel,
    value: isComplete ? text : null,
    disabled,
  };
  const isClearable = clearable && !disabled && dates.start != null;
  const pick = (next: DateRange) => {
    setDates(next);
    if (range !== true || next.end != null) setIsOpen(false);
  };
  const checkFocus = (open: boolean) => runAfterLeave(boxRef, open, onBlur);
  return (
    <Popover.Root
      open={isOpen}
      onOpenChange={(open) => setIsOpen(open)}
      onOpenChangeComplete={checkFocus}
    >
      <DateBox
        ref={ref}
        boxRef={boxRef}
        onBlur={() => checkFocus(isOpen)}
        buttonId={buttonId}
        ariaLabel={ariaLabel}
        describedBy={describedBy}
        hasName={hasName}
        text={text}
        placeholder={placeholder}
        required={required ? requiredState : null}
        clearLabel={isClearable ? clearLabel : null}
        onClear={() => setDates({ start: null, end: null })}
        slot={slot}
      />
      <CalendarPopup boxRef={boxRef} buttonId={buttonId} className={slot.popup}>
        <Calendar
          {...calendar}
          locale={locale}
          range={range}
          value={value}
          onChange={(next) => pick(toDateRange(next))}
        />
      </CalendarPopup>
      {name == null ? null : (
        <HiddenInputs
          name={name}
          dates={dates}
          isRange={range === true}
          disabled={disabled}
        />
      )}
    </Popover.Root>
  );
}

/** Sends the value with the form around the field. */
function HiddenInputs({
  name,
  dates,
  isRange,
  disabled,
}: {
  name: string;
  dates: DateRange;
  isRange: boolean;
  disabled: boolean;
}) {
  const start = toDateText(dates.start);
  if (!isRange) {
    return (
      <input type="hidden" name={name} value={start} disabled={disabled} />
    );
  }
  return (
    <>
      <input
        type="hidden"
        name={`${name}-start`}
        value={start}
        disabled={disabled}
      />
      <input
        type="hidden"
        name={`${name}-end`}
        value={toDateText(dates.end)}
        disabled={disabled}
      />
    </>
  );
}
