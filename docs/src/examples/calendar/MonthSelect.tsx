import { Calendar } from "@romardoinog/harmos-ui";

const FIRST_DAY = new Date(1930, 0, 1);
const LAST_DAY = new Date(2027, 0, 31);

export default function MonthSelect() {
  return (
    <Calendar
      showMonthSelect
      aria-label="Birthday"
      minDate={FIRST_DAY}
      maxDate={LAST_DAY}
      defaultValue={new Date(1994, 5, 12)}
    />
  );
}
