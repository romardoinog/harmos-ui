import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "date-picker",
  title: "DatePicker",
  aliases: ["Date picker"],
  group: "Inputs",
  summary:
    "A date picker is a field that opens a calendar, where a person selects a date or a range. Use it in a form. For a calendar that stays on the page, use `Calendar`.",
  api: ["DatePicker"],
  examples: [
    {
      file: "SingleDate",
      title: "One date",
      text: "`onChange` receives the selected date, and the calendar closes. If you set `clearable`, a button clears the field. Then the value is `null`.",
    },
    {
      file: "Period",
      title: "Range",
      text: "If you set `range`, the value has a `start` and an `end`. The calendar closes after the person selects the second day.",
    },
    {
      file: "Limits",
      title: "Limits",
      text: "`minDate` and `maxDate` set the first and the last day. `shouldDisableDate` disables single days. This example disables each Sunday.",
    },
    {
      file: "States",
      title: "States",
      text: "`error` makes the field red, and the `helperText` tells the person what is wrong. A `disabled` field does not open.",
    },
    {
      file: "Language",
      title: "Language",
      text: "`locale` translates the calendar and the text of the field. The locales come from `react-day-picker/locale`. For a different date format, set `format`.",
    },
    {
      file: "LeaveRequest",
      title: "In a form",
      text: "If you set a `name`, the field sends its date as `YYYY-MM-DD`. A range sends two values, here `leave-start` and `leave-end`. If you set `required` and the date is missing, the browser does not send the form.",
    },
  ],
} satisfies ComponentDoc;
