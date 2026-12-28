import { useId, useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";

import useCalendarValue, { toDateRange } from "../hooks/useCalendarValue";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, POPUP } from "../utils/classes";
import { CalendarPopup, DateBox } from "../utils/DatePickerParts";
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
  /** Names the field for a screen reader if it has no `label`. */
  "aria-label"?: string;
  classes?: SlotClasses<FieldSlot | "icon" | "clear" | "popup">;
}

/** Writes a date as "Mar 5, 2026", or as the language of the locale does. */
function formatDate(date: Date, locale: CalendarProps["locale"]) {
  const code = locale?.code ?? "en-US";
  return new Intl.DateTimeFormat(code, {
    dateStyle: "medium",
    // The grid is always Gregorian, but some languages have another calendar by default.
    calendar: "gregory",
  }).format(date);
}

/** The text of the field, or null if it is empty. */
function getText({ start, end }: DateRange, format: (date: Date) => string) {
  if (start == null) return null;
  if (end == null) return format(start);
  return `${format(start)} – ${format(end)}`;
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
    className,
    classes,
    ...props
  } = useThemeProps("DatePicker", inProps);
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
  format = (date) => formatDate(date, locale),
  requiredLabel = "Required",
  clearable = false,
  clearLabel = "Clear",
  name,
  "aria-label": ariaLabel,
  hasName,
  disabled,
  required,
  slot,
  ...calendar
}: Omit<DatePickerProps<Range>, "className" | "classes"> & {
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
  const buttonId = useId();
  const text = getText(dates, format);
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
  return (
    <Popover.Root open={isOpen} onOpenChange={(open) => setIsOpen(open)}>
      <DateBox
        boxRef={boxRef}
        buttonId={buttonId}
        ariaLabel={ariaLabel}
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

/** A date as `YYYY-MM-DD` in the time zone of the person. `toISOString` would give the day in UTC. */
function toDateText(date: Date | null) {
  if (date == null) return "";
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
