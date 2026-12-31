import { useMemo, useState, useSyncExternalStore } from "react";

/** Whether `date` lies in one of the months that a calendar shows from `firstMonth` on. */
function isInView(date: Date, firstMonth: Date, numberOfMonths: number) {
  const years = date.getFullYear() - firstMonth.getFullYear();
  const distance = years * 12 + date.getMonth() - firstMonth.getMonth();
  return distance >= 0 && distance < numberOfMonths;
}

/** A new `Date` object of the same day gives the same text, so it counts as no change. */
const getDay = (date: Date | null) => date?.toDateString() ?? null;

const subscribe = () => () => {};
/** The start of today as a number, so that two reads on one day are equal. */
const getToday = () => new Date().setHours(0, 0, 0, 0);
const getServerToday = () => null;

/**
 * Today in the browser. It is null on the server and in the render that hydrates its HTML, because
 * the page can be older than a day, and both must give the same HTML.
 */
function useToday() {
  const time = useSyncExternalStore(subscribe, getToday, getServerToday);
  return useMemo(() => (time == null ? null : new Date(time)), [time]);
}

/** The month that keeps the room of a calendar until the month of today is known. */
const PLACEHOLDER_MONTH = new Date(2000, 0);

/** A day that no calendar shows. Without a `today`, `react-day-picker` reads the clock itself. */
const NO_TODAY = new Date(1000, 0);

/**
 * Holds the first month that a `Calendar` shows: the month of `start`, else the month of today. If
 * the app sets a `start` that is not in view, the calendar moves to its month. A day that the
 * person picks is in view already, so `keepMonth` takes that day before the value changes, and the
 * calendar stays where it is. `setMonth` is for a move by the person, and it ends the effect of
 * `keepMonth`.
 */
export default function useCalendarMonth(
  start: Date | null,
  numberOfMonths: number,
) {
  const today = useToday();
  const [month, setMonth] = useState(() => start ?? today);
  const [lastDay, setLastDay] = useState(() => getDay(start));
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const day = getDay(start);
  // A change of state during render draws the new month at once. An effect would first show the old one.
  if (day !== lastDay) {
    setLastDay(day);
    setPickedDay(null);
    const isPick = day === pickedDay;
    const isShown =
      start == null ||
      (month != null && isInView(start, month, numberOfMonths));
    if (!isPick && !isShown) setMonth(start);
  } else if (month == null && today != null) {
    // The state keeps this month, so the calendar does not move by itself at the end of a month.
    setMonth(today);
  }

  const keepMonth = (picked: Date | null) => setPickedDay(getDay(picked));
  const moveTo = (next: Date) => {
    // The app can refuse a pick and set the same day later. By then, the day can be out of view.
    setPickedDay(null);
    setMonth(next);
  };
  const shownMonth = month ?? PLACEHOLDER_MONTH;
  const thisYear = (today ?? shownMonth).getFullYear();
  const startYear = start?.getFullYear() ?? thisYear;
  return {
    today: today ?? NO_TODAY,
    // The list of years. Without the year of `start`, the library would move the view to its end.
    years: {
      first: Math.min(thisYear - 100, startYear),
      last: Math.max(thisYear + 10, startYear),
    },
    month: shownMonth,
    // True until the calendar has a month of its own to show.
    isPlaceholder: month == null,
    setMonth: moveTo,
    keepMonth,
  };
}
