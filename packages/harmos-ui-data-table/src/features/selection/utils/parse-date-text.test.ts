import { describe, expect, it } from "vitest";

import parseDateText from "./parse-date-text";

const DAY = new Date(2026, 0, 31);
/** The day in the form of the browser, because the order of its parts depends on the place. */
const SHOWN_DAY = new Intl.DateTimeFormat().format(DAY);

describe("an ISO text", () => {
  it.each([
    ["2026-01-31", DAY],
    ["2026-1-5", new Date(2026, 0, 5)],
    ["2028-02-29", new Date(2028, 1, 29)],
    ["2026-01-31T10:30", new Date(2026, 0, 31, 10, 30)],
    ["2026-01-31T10:30:05.000Z", new Date(Date.UTC(2026, 0, 31, 10, 30, 5))],
  ])("gives a date: %s", (text, date) => {
    expect(parseDateText(text)).toEqual(date);
  });

  it.each(["2027-02-29", "2026-13-01", "2026-00-10", "2026-01-31T99:00"])(
    "gives null for a day or a time that does not exist: %s",
    (text) => {
      expect(parseDateText(text)).toBeNull();
    },
  );
});

describe("a text in the form that the table shows", () => {
  it("gives the day at midnight", () => {
    expect(parseDateText(SHOWN_DAY)).toEqual(DAY);
  });

  it.each([
    ["after midnight", new Date(2026, 0, 31, 0, 5, 9)],
    ["in the morning", new Date(2026, 0, 31, 9, 5, 9)],
    ["after noon", new Date(2026, 0, 31, 12, 5, 9)],
    ["in the evening", new Date(2026, 0, 31, 21, 5, 9)],
  ])("gives the same time %s", (_name, date) => {
    const format = new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });

    expect(parseDateText(format.format(date))).toEqual(date);
  });

  it("reads a short year as a year from 2000 on", () => {
    const format = new Intl.DateTimeFormat(undefined, {
      year: "2-digit",
      month: "numeric",
      day: "numeric",
    });

    expect(parseDateText(format.format(DAY))).toEqual(DAY);
  });

  it.each([
    ["12:30 AM", 0, 30],
    ["12:30 a.m.", 0, 30],
    ["9:00 am", 9, 0],
    ["12:00 PM", 12, 0],
    ["3:05 PM", 15, 5],
    ["3:05 p.m.", 15, 5],
    ["18:45", 18, 45],
  ])("reads the time %s", (time, hour, minute) => {
    const date = new Date(2026, 0, 31, hour, minute);

    expect(parseDateText(`${SHOWN_DAY} ${time}`)).toEqual(date);
  });

  it.each(["24:00", "10:60", "10:30:60", "13:00 PM"])(
    "gives null for the time %s",
    (time) => {
      expect(parseDateText(`${SHOWN_DAY} ${time}`)).toBeNull();
    },
  );
});

it.each(["", "soon", "2026", "1/2"])(
  "gives null for a text that is no date: '%s'",
  (text) => {
    expect(parseDateText(text)).toBeNull();
  },
);
