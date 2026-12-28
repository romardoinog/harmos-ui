const DAY_MS = 86_400_000;

/** Day 0 of a spreadsheet: 30 December 1899. */
const DAY_ZERO = Date.UTC(1899, 11, 30);

/**
 * Returns the days since 30 December 1899, which is how a spreadsheet stores a date. It reads
 * the local time, so the file shows the same day as the table.
 *
 * @example
 * toDateSerial(new Date(2026, 0, 15)) // → 46037
 */
export default function toDateSerial(date: Date): number {
  // `Date.UTC` takes the years 0 to 99 for 1900 to 1999, and these methods do not.
  const time = new Date(0);
  time.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  time.setUTCHours(
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
  return (time.getTime() - DAY_ZERO) / DAY_MS;
}
