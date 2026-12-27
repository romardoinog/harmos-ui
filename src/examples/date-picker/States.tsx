import { DatePicker } from "@romardoinog/harmos-ui";

const FIRST_DAY = new Date(2027, 0, 4);
const LAST_DAY = new Date(2027, 0, 29);

export default function States() {
  return (
    <>
      <DatePicker
        error
        label="Start of the course"
        helperText="Pick a date to continue."
        minDate={FIRST_DAY}
        maxDate={LAST_DAY}
        className="max-w-60"
      />
      <DatePicker
        disabled
        label="Day of the exam"
        helperText="The school sets this date."
        defaultValue={LAST_DAY}
        className="max-w-60"
      />
    </>
  );
}
