import { useRef } from "react";
import { useDirection } from "@base-ui/react/direction-provider";
import {
  type ChevronProps,
  DayPicker,
  type DayPickerProps,
  type Matcher,
} from "react-day-picker";

import useCalendarMonth from "../hooks/useCalendarMonth";
import useCalendarValue, { getNextDates } from "../hooks/useCalendarValue";
import createStyles from "../theme/createStyles";
import { type Color, type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "w-fit max-w-full min-w-0 text-sm text-ink",
    // Seven days of full size. On a very narrow phone, the days share the width that is left.
    month: "flex w-63 max-w-full flex-col gap-1 pointer-coarse:w-77",
    caption: "flex h-9 items-center justify-center pointer-coarse:h-11",
    // The bar lies over the caption. It lets a press through to the lists for month and year.
    nav: "pointer-events-none absolute inset-x-0 top-0 flex h-9 items-center justify-between pointer-coarse:h-11",
    weekday: "h-8 p-0 text-center text-xs font-normal text-muted",
    day: `grid h-9 w-full place-items-center rounded-lg tabular-nums transition-colors hover:bg-ink/8 focus-visible:relative focus-visible:z-10 disabled:pointer-events-none disabled:opacity-35 aria-disabled:pointer-events-none aria-disabled:opacity-35 motion-reduce:transition-none pointer-coarse:h-11 ${FOCUS_RING}`,
  },
});

const NAV_BUTTON = `pointer-events-auto grid size-8 place-items-center rounded-xl text-lg text-muted transition-colors hover:bg-ink/8 hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-35 motion-reduce:transition-none pointer-coarse:size-11 ${FOCUS_RING}`;

/** The classes of the parts of `react-day-picker` that an app cannot change by name. */
const FIXED_CLASSES = {
  months: "relative flex flex-col gap-6 md:flex-row",
  button_previous: NAV_BUTTON,
  button_next: NAV_BUTTON,
  caption_label: "inline-flex items-center gap-1 font-(weight:--label-weight)",
  dropdowns: "relative flex items-center gap-0.5",
  dropdown_root:
    "relative inline-flex h-8 items-center rounded-xl px-1.5 outline-offset-2 outline-(--focus-color,var(--tone-text)) hover:bg-ink/8 has-focus-visible:outline-(length:--focus-width) pointer-coarse:h-11",
  // The invisible list lies over its text, so the text can have the look of the calendar.
  dropdown:
    "absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0 [&>option]:bg-card [&>option]:text-ink",
  month_grid:
    "w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-0.5",
  day: "p-0",
  today:
    "[&>button]:ring-1 [&>button]:ring-(--tone-text) [&>button]:ring-inset",
  outside: "[&>button]:opacity-60",
  range_start: "rounded-s-lg bg-(--tone)/12",
  range_middle: "bg-(--tone)/12 first:rounded-s-lg last:rounded-e-lg",
  range_end: "rounded-e-lg bg-(--tone)/12",
  hidden: "invisible",
} as const satisfies DayPickerProps["classNames"];

// `selected` of the library also covers the days inside a range, and only the ends are filled.
const CHOSEN_DAY =
  "[&>button]:bg-(--tone) [&>button]:font-(weight:--label-weight) [&>button]:text-(--on-tone) [&>button]:hover:bg-(--tone-hover)";

/** The first and the last day of a period. `end` is null until the person picks it. */
export interface DateRange {
  start: Date | null;
  end: Date | null;
}

/** The value of a `Calendar`: a `DateRange` with `range`, else a date or null. */
export type CalendarValue<Range extends boolean> = Range extends true
  ? DateRange
  : Date | null;

/** The props of `Calendar`. */
export interface CalendarProps<Range extends boolean = false> {
  /** Picks a first and a last day in place of one day. */
  range?: Range;
  value?: CalendarValue<Range>;
  defaultValue?: CalendarValue<Range>;
  /** Receives the new value. In a range, the first click gives a value without an `end`. */
  onChange?: (value: CalendarValue<Range>) => void;
  /** The first day that a person can pick. */
  minDate?: Date;
  /** The last day that a person can pick. */
  maxDate?: Date;
  /** Returns true for a day that a person cannot pick. A range can still go across such a day. */
  shouldDisableDate?: (date: Date) => boolean;
  /**
   * The months in view at once. They stand side by side from the `md` breakpoint, and below each
   * other on a narrower screen. It is 1 by default.
   */
  numberOfMonths?: number;
  /**
   * Shows a list for the month and one for the year. Without `minDate` and `maxDate`, the years go
   * from 100 years ago to ten years from now, and they include the year of the value.
   */
  showMonthSelect?: boolean;
  /** 0 is Sunday. Without it, the locale decides. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * A locale of `react-day-picker/locale`. It translates the names and the labels, and it also
   * sets the text of a `DatePicker`.
   */
  locale?: DayPickerProps["locale"];
  /**
   * Leaves out the days of other months that fill the first and the last week. It is off by
   * default.
   */
  hideOutsideDays?: boolean;
  /** Moves the focus to the chosen day, or to today. */
  autoFocus?: boolean;
  color?: Color;
  /** The name of the calendar for a screen reader. */
  "aria-label"?: string;
  className?: string;
  classes?: SlotClasses<
    "root" | "month" | "caption" | "nav" | "weekday" | "day"
  >;
}

/** The arrow icons of the calendar. */
function Arrow({ orientation }: ChevronProps) {
  if (orientation === "down") return <ChevronDownIcon />;
  const Icon = orientation === "right" ? ChevronRightIcon : ChevronLeftIcon;
  return <Icon className="rtl:-scale-x-100" />;
}

const COMPONENTS = { Chevron: Arrow } as const;

/** The chosen days and their look, in the form that `react-day-picker` takes. */
function getSelection({ start, end }: DateRange, isRange: boolean) {
  const marks = {
    modifiers: { chosen: [start, end].filter((date) => date != null) },
    modifiersClassNames: { chosen: CHOSEN_DAY },
  };
  const from = start ?? undefined;
  if (!isRange) return { ...marks, mode: "single", selected: from } as const;
  const selected = { from, to: end ?? undefined };
  return { ...marks, mode: "range", selected } as const;
}

/** The days that a person cannot pick, and the months that the arrows can reach. */
function getLimits(
  {
    minDate,
    maxDate,
    shouldDisableDate,
    showMonthSelect = false,
  }: CalendarProps,
  years: { first: number; last: number },
) {
  const disabled: Array<Matcher> = [];
  if (minDate != null) disabled.push({ before: minDate });
  if (maxDate != null) disabled.push({ after: maxDate });
  if (shouldDisableDate != null) disabled.push(shouldDisableDate);
  let startMonth = minDate;
  let endMonth = maxDate;
  if (showMonthSelect) {
    const firstYear = minDate?.getFullYear() ?? years.first;
    // The list of the library ends with this year, which leaves no date in the future.
    startMonth ??= new Date(years.first, 0);
    endMonth ??= new Date(Math.max(firstYear + 10, years.last), 11);
  }
  return { disabled, startMonth, endMonth };
}

/** A month of days to pick one date or a range from. */
export default function Calendar<Range extends boolean = false>(
  inProps: CalendarProps<Range>,
) {
  const {
    range,
    value,
    defaultValue,
    onChange,
    minDate,
    maxDate,
    shouldDisableDate,
    numberOfMonths = 1,
    showMonthSelect = false,
    hideOutsideDays = false,
    color = "primary",
    "aria-label": label,
    className,
    classes,
    ...props
  } = useThemeProps("Calendar", inProps);
  const slot = useSlotClasses(
    "Calendar",
    styles,
    { className, classes },
    { color },
  );
  const state = { range, value, defaultValue, onChange };
  const rootRef = useRef<HTMLFieldSetElement>(null);
  const { dates, setDates } = useCalendarValue(rootRef, state);
  const view = useCalendarMonth(dates.start, numberOfMonths);
  const pick = (_: unknown, date: Date) => {
    const next = getNextDates(dates, date, range === true);
    view.keepMonth(next.start);
    setDates(next);
  };
  const limits = { minDate, maxDate, shouldDisableDate, showMonthSelect };
  return (
    <fieldset
      ref={rootRef}
      aria-label={label}
      className={view.isPlaceholder ? `invisible ${slot.root}` : slot.root}
    >
      <DayPicker
        // A new key lets `autoFocus` act on the month of today, and not on the invisible one.
        key={view.isPlaceholder ? "placeholder" : "month"}
        {...props}
        {...getSelection(dates, range === true)}
        {...getLimits(limits, view.years)}
        required
        onSelect={pick}
        dir={useDirection()}
        numberOfMonths={numberOfMonths}
        today={view.today}
        month={view.month}
        onMonthChange={view.setMonth}
        captionLayout={showMonthSelect ? "dropdown" : "label"}
        showOutsideDays={!hideOutsideDays}
        components={COMPONENTS}
        classNames={getClassNames(slot)}
      />
    </fieldset>
  );
}

/** Gives the parts of `react-day-picker` the classes of the slots. */
function getClassNames(
  slot: Readonly<
    Record<"month" | "caption" | "nav" | "weekday" | "day", string>
  >,
): DayPickerProps["classNames"] {
  return {
    ...FIXED_CLASSES,
    month: slot.month,
    month_caption: slot.caption,
    nav: slot.nav,
    weekday: slot.weekday,
    day_button: slot.day,
  };
}
