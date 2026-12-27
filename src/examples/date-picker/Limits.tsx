import { DatePicker } from "@romardoinog/harmos-ui";

const FIRST_DAY = new Date(2027, 0, 5);
const LAST_DAY = new Date(2027, 0, 28);

const isSunday = (date: Date) => date.getDay() === 0;

export default function Limits() {
  return (
    <DatePicker
      label="Day of the pickup"
      helperText="From 5 to 28 January, but not on a Sunday."
      minDate={FIRST_DAY}
      maxDate={LAST_DAY}
      shouldDisableDate={isSunday}
      className="max-w-sm"
    />
  );
}
