import { Calendar } from "@romardoinog/harmos-ui";

const FIRST_DAY = new Date(2027, 0, 5);
const LAST_DAY = new Date(2027, 0, 28);

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

export default function Limits() {
  return (
    <Calendar
      aria-label="Day of the repair"
      minDate={FIRST_DAY}
      maxDate={LAST_DAY}
      shouldDisableDate={isWeekend}
      hideOutsideDays
    />
  );
}
