import { type RefObject } from "react";

import {
  type CalendarProps,
  type CalendarValue,
  type DateRange,
} from "../components/Calendar";
import useFormValue from "./useFormValue";

/** Gives each value of a `Calendar` one shape: a single date is the `start` of a range. */
export function toDateRange(value: DateRange | Date | null): DateRange {
  if (value == null) return { start: null, end: null };
  if (value instanceof Date) return { start: value, end: null };
  return value;
}

/** The days after a click. In a range, it is a new start, or the second end if only a start is set. */
export function getNextDates(
  { start, end }: DateRange,
  date: Date,
  isRange: boolean,
): DateRange {
  if (!isRange || start == null || end != null) {
    return { start: date, end: null };
  }
  if (date < start) return { start: date, end: start };
  return { start, end: date };
}

/**
 * Holds the value of a `Calendar` or a `DatePicker`, controlled or not. Both work with the shape
 * of `toDateRange` inside. The app still receives the shape that `range` asks for.
 */
export default function useCalendarValue<Range extends boolean>(
  elementRef: RefObject<Element | null>,
  {
    range,
    value,
    defaultValue,
    onChange,
  }: Pick<
    CalendarProps<Range>,
    "range" | "value" | "defaultValue" | "onChange"
  >,
) {
  const [current, setCurrent] = useFormValue<DateRange | Date | null>(
    elementRef,
    value,
    defaultValue ?? null,
  );
  const dates = toDateRange(current);

  // TypeScript cannot link the check of `range` to the type `Range`, so the shape needs a cast.
  const toValue = (next: DateRange) =>
    (range === true ? next : next.start) as CalendarValue<Range>;
  const setDates = (next: DateRange) => {
    const nextValue = toValue(next);
    setCurrent(nextValue);
    onChange?.(nextValue);
  };
  return { dates, value: toValue(dates), setDates };
}
