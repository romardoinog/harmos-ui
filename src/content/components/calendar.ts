import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "calendar",
  title: "Calendar",
  group: "Inputs",
  summary:
    "A calendar shows a month of days on the page. Use it to select one date or a range. For a field that opens a calendar, use `DatePicker`.",
  api: ["Calendar"],
  examples: [
    {
      file: "SingleDate",
      title: "One date",
      text: "`onChange` receives the selected date. On a very narrow screen, the days become narrower, so that the calendar fits.",
    },
    {
      file: "Period",
      title: "Range",
      text: "If you set `range`, the value has a `start` and an `end`. The `end` is `null` until the person selects the second day. `numberOfMonths` shows more months.",
    },
    {
      file: "Limits",
      title: "Limits",
      text: "`minDate` and `maxDate` set the first and the last day. `shouldDisableDate` disables single days. This example disables each Saturday and Sunday.",
    },
    {
      file: "MonthSelect",
      title: "Month and year lists",
      text: "`showMonthSelect` adds a list for the month and a list for the year. Use it for a date many months from today, for example a birthday.",
    },
    {
      file: "Language",
      title: "Language and week start",
      text: "`locale` takes a locale of `react-day-picker/locale`. It translates the names and sets the first day of the week. `weekStartsOn` changes only the first day, and 1 is Monday.",
    },
    {
      file: "Booking",
      title: "Book a visit",
      text: "The person selects a day first. Then the person selects one of the free times. A new day clears the time.",
    },
  ],
} satisfies ComponentDoc;
