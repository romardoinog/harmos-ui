import { useState } from "react";
import { Calendar } from "@romardoinog/harmos-ui";

const LONG_DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "full" });

export default function SingleDate() {
  const [date, setDate] = useState<Date | null>(new Date(2027, 0, 15));
  return (
    <>
      <Calendar
        aria-label="Day of the delivery"
        value={date}
        onChange={setDate}
      />
      <p className="w-full text-sm text-muted">
        Delivery: {date == null ? "no date" : LONG_DATE.format(date)}
      </p>
    </>
  );
}
