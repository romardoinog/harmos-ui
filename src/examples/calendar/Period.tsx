import { useState } from "react";
import { Calendar, type DateRange } from "@romardoinog/harmos-ui";

const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

const formatDay = (date: Date | null) =>
  date == null ? "not chosen" : SHORT_DATE.format(date);

export default function Period() {
  const [stay, setStay] = useState<DateRange>({
    start: new Date(2027, 0, 18),
    end: new Date(2027, 0, 22),
  });
  return (
    <>
      <Calendar
        range
        aria-label="Days of the stay"
        numberOfMonths={2}
        value={stay}
        onChange={setStay}
      />
      <p className="w-full text-sm text-muted">
        Arrival: {formatDay(stay.start)}. Departure: {formatDay(stay.end)}.
      </p>
    </>
  );
}
