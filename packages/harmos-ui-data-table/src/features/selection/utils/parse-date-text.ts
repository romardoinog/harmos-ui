const DATE_ONLY = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const ISO_START = /^(\d{4})-(\d{2})-(\d{2})T/;

/** The order of the day, the month and the year in the dates that the table shows. */
const SHOWN_ORDER = new Intl.DateTimeFormat()
  .formatToParts(new Date(2000, 0, 1))
  .map(({ type }) => type)
  .filter((type) => type === "day" || type === "month" || type === "year");

/** Returns null for a day that does not exist, for example 31 February. */
function createDate(
  [year, month, day]: [number, number, number],
  [hour, minute, second]: [number, number, number],
) {
  const date = new Date(2000, 0, 1, hour, minute, second);
  // Not in the constructor, which reads the year 26 as 1926. A date input sends `0026`.
  date.setFullYear(year, month - 1, day);
  const isSameDay = date.getMonth() === month - 1 && date.getDate() === day;
  return isSameDay && hour < 24 && minute < 60 && second < 60 ? date : null;
}

/** Turns an hour with AM or PM into an hour from 0 to 23. */
function toFullHour(hour: number, text: string) {
  // `3:05PM` has no space, so a digit can stand in front too.
  if (/(?:\b|\d)p\.?m\b/i.test(text)) return hour === 12 ? 12 : hour + 12;
  return /(?:\b|\d)a\.?m\b/i.test(text) && hour === 12 ? 0 : hour;
}

/**
 * Reads a date: an ISO text, or a text in the form that the table shows it. Returns null if the
 * text is no date.
 */
export default function parseDateText(text: string): Date | null {
  const isoStart = ISO_START.exec(text);
  if (isoStart != null) {
    const [, year, month, day] = isoStart;
    // `new Date` turns 31 February into 3 March.
    const isDay =
      createDate([Number(year), Number(month), Number(day)], [0, 0, 0]) != null;
    if (!isDay) return null;
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const dateOnly = DATE_ONLY.exec(text);
  if (dateOnly != null) {
    // `new Date("2026-01-31")` is midnight in UTC, which is another day in some places.
    const [, year, month, day] = dateOnly;
    return createDate([Number(year), Number(month), Number(day)], [0, 0, 0]);
  }
  const numbers = (text.match(/\d+/g) ?? []).map(Number);
  if (numbers.length < 3) return null;
  const parts = { day: 0, month: 0, year: 0 };
  SHOWN_ORDER.forEach((type, index) => {
    parts[type] = numbers[index] ?? 0;
  });
  // The text that the table shows can have a short year, for example `1/31/26`.
  if (parts.year < 100) parts.year += 2000;
  const [hour = 0, minute = 0, second = 0] = numbers.slice(3);
  return createDate(
    [parts.year, parts.month, parts.day],
    [toFullHour(hour, text), minute, second],
  );
}
