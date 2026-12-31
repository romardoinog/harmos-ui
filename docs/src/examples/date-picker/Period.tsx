import { DatePicker } from "@romardoinog/harmos-ui";

const STAY = { start: new Date(2027, 0, 18), end: new Date(2027, 0, 22) };

export default function Period() {
  return (
    <DatePicker
      range
      label="Days of the stay"
      numberOfMonths={2}
      defaultValue={STAY}
      className="max-w-sm"
    />
  );
}
