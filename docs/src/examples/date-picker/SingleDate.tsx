import { useState } from "react";
import { DatePicker } from "@romardoinog/harmos-ui";

export default function SingleDate() {
  const [date, setDate] = useState<Date | null>(new Date(2027, 0, 15));
  return (
    <>
      <DatePicker
        clearable
        label="Due date"
        value={date}
        onChange={setDate}
        className="max-w-sm"
      />
      <p className="w-full text-sm text-muted">
        Value: {date == null ? "null" : date.toDateString()}
      </p>
    </>
  );
}
