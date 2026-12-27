import { useState } from "react";

/** Whether `date` lies in one of the months that a calendar shows from `firstMonth` on. */
function isInView(date: Date, firstMonth: Date, numberOfMonths: number) {
  const years = date.getFullYear() - firstMonth.getFullYear();
  const distance = years * 12 + date.getMonth() - firstMonth.getMonth();
  return distance >= 0 && distance < numberOfMonths;
}

/** A new `Date` object of the same day gives the same text, so it counts as no change. */
const getDay = (date: Date | null) => date?.toDateString() ?? null;

/**
 * Holds the first month that a `Calendar` shows. If the app sets a `start` that is not in view,
 * the calendar moves to its month. A day that the person picks is in view already, so `keepMonth`
 * takes that day before the value changes, and the calendar stays where it is. `setMonth` is for a
 * move by the person, and it ends the effect of `keepMonth`.
 */
export default function useCalendarMonth(
  start: Date | null,
  numberOfMonths: number,
) {
  const [month, setMonth] = useState(() => start ?? new Date());
  const [lastDay, setLastDay] = useState(() => getDay(start));
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const day = getDay(start);
  // A change of state during render draws the new month at once. An effect would first show the old one.
  if (day !== lastDay) {
    setLastDay(day);
    setPickedDay(null);
    const isPick = day === pickedDay;
    if (start != null && !isPick && !isInView(start, month, numberOfMonths)) {
      setMonth(start);
    }
  }

  const keepMonth = (picked: Date | null) => setPickedDay(getDay(picked));
  const moveTo = (next: Date) => {
    // The app can refuse a pick and set the same day later. By then, the day can be out of view.
    setPickedDay(null);
    setMonth(next);
  };
  return { month, setMonth: moveTo, keepMonth };
}
